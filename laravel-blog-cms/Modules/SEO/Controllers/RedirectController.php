<?php

namespace Modules\SEO\Controllers;

use App\Http\Controllers\Controller;
use App\Support\AuthorizesAdminPermissions;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Modules\SEO\Models\Redirect;

class RedirectController extends Controller
{
    use AuthorizesAdminPermissions;

    public function index(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage redirects', 'manage seo'], 'You do not have permission to manage SEO redirects.')) {
            return $denied;
        }

        $redirects = Redirect::latest()->paginate(20)->withQueryString();
        return view('admin.seo.redirects', compact('redirects'));
    }

    public function store(Request $request)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage redirects', 'manage seo'], 'You do not have permission to create SEO redirects.')) {
            return $denied;
        }

        $request->validate([
            'old_url' => 'required|string|max:255',
            'new_url' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (!HtmlSanitizer::isSafeUrl((string) $value, true, false)) {
                        $fail('Destination URL must be an internal path (/...) or a valid http/https URL.');
                    }
                },
            ],
            'type' => 'required|in:301,302',
        ]);

        $oldUrl = '/' . ltrim((string) $request->old_url, '/');
        $newUrl = trim((string) $request->new_url);
        $newPath = parse_url($newUrl, PHP_URL_PATH) ?: $newUrl;

        if ($oldUrl === $newPath) {
            return back()->withErrors(['new_url' => 'Self-redirects are not permitted.'])->withInput();
        }
        if (Redirect::where('old_url', $newPath)->exists() || Redirect::where('new_url', $oldUrl)->exists()) {
            return back()->withErrors(['new_url' => 'Redirect chain or loop detected: destination already maps to another redirect rule.'])->withInput();
        }

        Redirect::create([
            'old_url' => $oldUrl,
            'new_url' => $newUrl,
            'type' => (int) $request->type,
        ]);

        return back()->with('success', 'Redirect mapping added successfully.');
    }

    public function update(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage redirects', 'manage seo'], 'You do not have permission to update SEO redirects.')) {
            return $denied;
        }

        $redirect = Redirect::findOrFail($id);

        $request->validate([
            'old_url' => 'required|string|max:255',
            'new_url' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (!HtmlSanitizer::isSafeUrl((string) $value, true, false)) {
                        $fail('Destination URL must be an internal path (/...) or a valid http/https URL.');
                    }
                },
            ],
            'type' => 'required|in:301,302',
        ]);

        $oldUrl = '/' . ltrim((string) $request->old_url, '/');
        $newUrl = trim((string) $request->new_url);
        $newPath = parse_url($newUrl, PHP_URL_PATH) ?: $newUrl;

        if ($oldUrl === $newPath) {
            return back()->withErrors(['new_url' => 'Self-redirects are not permitted.'])->withInput();
        }
        if (Redirect::where('id', '!=', $redirect->id)->where(function ($q) use ($oldUrl, $newPath) {
            $q->where('old_url', $newPath)->orWhere('new_url', $oldUrl);
        })->exists()) {
            return back()->withErrors(['new_url' => 'Redirect chain or loop detected: destination conflicts with an existing redirect rule.'])->withInput();
        }

        $redirect->update([
            'old_url' => $oldUrl,
            'new_url' => $newUrl,
            'type' => (int) $request->type,
        ]);

        return back()->with('success', 'Redirect mapping updated successfully.');
    }

    public function destroy(Request $request, $id)
    {
        if ($denied = $this->authorizeAdmin($request, ['manage redirects', 'manage seo'], 'You do not have permission to delete SEO redirects.')) {
            return $denied;
        }

        $redirect = Redirect::findOrFail($id);
        $redirect->delete();

        return back()->with('success', 'Redirect mapping deleted successfully.');
    }
}
