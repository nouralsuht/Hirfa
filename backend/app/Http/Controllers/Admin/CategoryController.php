<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Manage the craft categories.
 */
class CategoryController extends Controller
{
    /**
     * GET /api/admin/categories
     */
    public function index()
    {
        return Category::withCount('courses')->orderBy('name')->get();
    }

    /**
     * POST /api/admin/categories
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'description' => ['nullable', 'string', 'max:2000'],
            'image' => ['nullable', 'string', 'max:255'],
        ]);

        // The slug is the name in URL form, for example "Candle making" becomes "candle-making".
        $data['slug'] = Str::slug($data['name']);

        // Distinct names can normalize to the same slug, so name uniqueness alone is insufficient.
        if (Category::where('slug', $data['slug'])->exists()) {
            return response()->json(['message' => 'A category with a very similar name already exists.'], 422);
        }

        return response()->json(['category' => Category::create($data)], 201);
    }

    /**
     * PUT /api/admin/categories/{category}
     */
    public function update(Request $request, Category $category)
    {
        $data = $request->validate([
            // The name must be unique, but the category may keep its own name.
            'name' => ['required', 'string', 'max:255', Rule::unique('categories', 'name')->ignore($category->id)],
            'description' => ['nullable', 'string', 'max:2000'],
            'image' => ['nullable', 'string', 'max:255'],
        ]);

        $data['slug'] = Str::slug($data['name']);

        if (Category::where('slug', $data['slug'])->where('id', '!=', $category->id)->exists()) {
            return response()->json(['message' => 'A category with a very similar name already exists.'], 422);
        }

        $category->update($data);

        return ['category' => $category];
    }

    /**
     * DELETE /api/admin/categories/{category}
     * A category that courses are using cannot be deleted.
     */
    public function destroy(Category $category)
    {
        if ($category->courses()->exists()) {
            return response()->json(['message' => 'This category is used by courses, so it cannot be deleted.'], 422);
        }

        $category->delete();

        return ['message' => 'Category deleted.'];
    }
}
