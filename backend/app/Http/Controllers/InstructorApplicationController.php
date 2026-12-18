<?php

namespace App\Http\Controllers;

use App\Models\InstructorDocument;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class InstructorApplicationController extends Controller
{
    public function show(Request $request)
    {
        return $request->user()->instructorProfile->load(['documents', 'user:id,name,phone']);
    }

    public function store(Request $request)
    {
        $profile = $request->user()->instructorProfile;
        $hasCv = $profile->documents()->where('kind', 'cv')->exists();
        $hasCertificates = $profile->documents()->where('kind', 'certificate')->exists();
        $hasWorkImages = $profile->documents()->where('kind', 'work_image')->exists();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'city' => ['required', 'string', 'max:120'],
            'specialization' => ['required', 'string', 'max:255'],
            'experience_years' => ['required', 'integer', 'min:0', 'max:80'],
            'bio' => ['required', 'string', 'min:30', 'max:5000'],
            'teaching_experience' => ['required', 'string', 'max:5000'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
            'cv' => [$hasCv ? 'sometimes' : 'required', 'file', 'mimes:pdf', 'max:5120'],
            'certificates' => [$hasCertificates ? 'sometimes' : 'required', 'array', 'min:1', 'max:5'],
            'certificates.*' => ['file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
            'work_images' => [$hasWorkImages ? 'sometimes' : 'required', 'array', 'min:1', 'max:5'],
            'work_images.*' => ['image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'accept_instructor_terms' => ['required', 'accepted'],
            'confirm_accuracy' => ['required', 'accepted'],
        ]);

        if ($profile->approval_status === 'approved' || ($profile->submitted_at && $profile->approval_status !== 'rejected')) {
            throw ValidationException::withMessages(['application' => 'An application is already under review or approved.']);
        }

        $storedPaths = [];
        $oldPaths = [];
        try {
            DB::transaction(function () use ($request, $data, $profile, &$storedPaths, &$oldPaths) {
                $locked = $profile->newQuery()->whereKey($profile->id)->lockForUpdate()->firstOrFail();
                if ($locked->approval_status === 'approved' || ($locked->submitted_at && $locked->approval_status !== 'rejected')) {
                    throw ValidationException::withMessages(['application' => 'An application is already under review or approved.']);
                }

                $request->user()->update(['name' => $data['name'], 'phone' => $data['phone']]);
                $locked->update([
                    'city' => $data['city'],
                    'specialization' => $data['specialization'],
                    'experience_years' => $data['experience_years'],
                    'bio' => $data['bio'],
                    'teaching_experience' => $data['teaching_experience'],
                    'portfolio_url' => $data['portfolio_url'] ?? null,
                    'approval_status' => 'pending',
                    'rejection_reason' => null,
                    'approved_by' => null,
                    'approved_at' => null,
                    'submitted_at' => now(),
                    'instructor_terms_accepted_at' => now(),
                    'accuracy_confirmed_at' => now(),
                ]);

                foreach (['cv' => 'cv', 'certificates' => 'certificate', 'work_images' => 'work_image'] as $field => $kind) {
                    if (! $request->hasFile($field)) {
                        continue;
                    }

                    $oldPaths = array_merge($oldPaths, $locked->documents()->where('kind', $kind)->pluck('path')->all());
                    $locked->documents()->where('kind', $kind)->delete();
                    $files = $field === 'cv' ? [$request->file('cv')] : $request->file($field);
                    foreach ($files as $file) {
                        $path = $file->store('instructor-applications/'.$locked->id, 'local');
                        $storedPaths[] = $path;
                        $locked->documents()->create(['kind' => $kind, 'path' => $path, 'original_name' => $file->getClientOriginalName()]);
                    }
                }
            });
        } catch (\Throwable $error) {
            Storage::disk('local')->delete($storedPaths);
            throw $error;
        }

        Storage::disk('local')->delete($oldPaths);

        return response()->json(['message' => 'Application submitted for review.'], 201);
    }

    public function download(Request $request, InstructorDocument $document)
    {
        $profile = $document->instructorProfile;
        abort_unless($request->user()->role === 'admin' || $profile->user_id === $request->user()->id, 403);

        return Storage::disk('local')->download($document->path, $document->original_name);
    }
}
