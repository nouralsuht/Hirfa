<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

/**
 * The instructor's professional profile and portfolio.
 */
class ProfileController extends Controller
{
    /**
     * GET /api/instructor/profile
     */
    public function show(Request $request)
    {
        $user = $request->user();
        $profile = $user->instructorProfile;

        return [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'profile_image' => $user->profile_image,
            'city' => $profile->city,
            'bio' => $profile->bio,
            'specialization' => $profile->specialization,
            'experience_years' => $profile->experience_years,
            'teaching_experience' => $profile->teaching_experience,
            'portfolio_url' => $profile->portfolio_url,
        ];
    }

    /**
     * PUT /api/instructor/profile
     * The name and phone are saved on the user, the rest on the instructor profile.
     */
    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'profile_image' => ['nullable', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:120'],
            'bio' => ['required', 'string', 'min:30', 'max:5000'],
            'specialization' => ['required', 'string', 'max:255'],
            'experience_years' => ['required', 'integer', 'min:0', 'max:80'],
            'teaching_experience' => ['nullable', 'string', 'max:5000'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
        ]);

        $user = $request->user();

        $user->update([
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'profile_image' => $data['profile_image'] ?? null,
        ]);

        $user->instructorProfile->update([
            'city' => $data['city'],
            'bio' => $data['bio'],
            'specialization' => $data['specialization'],
            'experience_years' => $data['experience_years'],
            'teaching_experience' => $data['teaching_experience'] ?? null,
            'portfolio_url' => $data['portfolio_url'] ?? null,
        ]);

        return $this->show($request);
    }
}
