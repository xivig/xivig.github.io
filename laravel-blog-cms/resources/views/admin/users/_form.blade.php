@if ($errors->any())
    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4" role="alert">
        <div class="fw-bold mb-1"><i class="bi bi-exclamation-circle-fill me-2"></i>Please check the form inputs:</div>
        <ul class="mb-0 ps-3 small">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
@endif

@php
    $editing = isset($user);
    $assignedRoles = old('roles', $editing ? $user->roles->pluck('name')->all() : []);
    $selectedStatus = old('status', $editing ? ($user->status ?? 'active') : 'active');
@endphp

<div class="row g-4">
    <div class="col-lg-8">
        <div class="card card-box border-0 shadow-sm p-4 p-lg-5">
            <h5 class="fw-black text-main mb-1">Account Information</h5>
            <p class="text-muted extra-small mb-4">Configure login credentials, public author profile, and account status.</p>

            <div class="row g-3">
                <div class="col-md-6">
                    <label for="userName" class="form-label extra-small fw-bold text-uppercase text-muted">Full Name</label>
                    <input id="userName" type="text" name="name" class="form-control rounded-3" value="{{ old('name', $editing ? $user->name : '') }}" required>
                </div>

                <div class="col-md-6">
                    <label for="userUsername" class="form-label extra-small fw-bold text-uppercase text-muted">Username</label>
                    <div class="input-group">
                        <span class="input-group-text bg-light border-end-0 rounded-start-3">@</span>
                        <input id="userUsername" type="text" name="username" class="form-control rounded-end-3 border-start-0" value="{{ old('username', $editing ? $user->username : '') }}" required>
                    </div>
                </div>

                <div class="col-md-6">
                    <label for="userEmail" class="form-label extra-small fw-bold text-uppercase text-muted">Email Address</label>
                    <input id="userEmail" type="email" name="email" class="form-control rounded-3" value="{{ old('email', $editing ? $user->email : '') }}" required>
                </div>

                <div class="col-md-6">
                    <label for="userStatus" class="form-label extra-small fw-bold text-uppercase text-muted">Account Status</label>
                    <select id="userStatus" name="status" class="form-select rounded-3" required>
                        @foreach($statuses as $statusOption)
                            <option value="{{ $statusOption }}" {{ $selectedStatus === $statusOption ? 'selected' : '' }}>{{ ucfirst($statusOption) }}</option>
                        @endforeach
                    </select>
                </div>

                <div class="col-md-6">
                    <label for="userPassword" class="form-label extra-small fw-bold text-uppercase text-muted">
                        {{ $editing ? 'New Password (Optional)' : 'Password' }}
                    </label>
                    <input id="userPassword" type="password" name="password" class="form-control rounded-3" {{ $editing ? '' : 'required' }} placeholder="{{ $editing ? 'Leave blank to keep current password' : 'Minimum 8 characters' }}" autocomplete="new-password">
                </div>

                <div class="col-md-6">
                    <label for="userPasswordConfirm" class="form-label extra-small fw-bold text-uppercase text-muted">Confirm Password</label>
                    <input id="userPasswordConfirm" type="password" name="password_confirmation" class="form-control rounded-3" {{ $editing ? '' : 'required' }} placeholder="Repeat password" autocomplete="new-password">
                </div>

                <div class="col-12">
                    <label for="userWebsite" class="form-label extra-small fw-bold text-uppercase text-muted">Website (Optional)</label>
                    <input id="userWebsite" type="url" name="website" class="form-control rounded-3" value="{{ old('website', $editing ? $user->website : '') }}" placeholder="https://example.com">
                </div>

                <div class="col-12">
                    <label for="userBio" class="form-label extra-small fw-bold text-uppercase text-muted">Bio (Optional)</label>
                    <textarea id="userBio" name="bio" class="form-control rounded-3" rows="3" placeholder="Short author or team biography...">{{ old('bio', $editing ? $user->bio : '') }}</textarea>
                </div>
            </div>
        </div>
    </div>

    <div class="col-lg-4">
        <div class="card card-box border-0 shadow-sm p-4 mb-4">
            <h5 class="fw-black text-main mb-2">Role Assignments</h5>
            <p class="text-muted extra-small mb-3">Assign one or more Spatie roles to control CMS permissions.</p>

            <div class="vstack gap-2">
                @foreach($roles as $role)
                    <label class="d-flex align-items-center justify-content-between p-2.5 rounded-3 border cursor-pointer">
                        <span class="d-flex align-items-center gap-2">
                            <input
                                type="checkbox"
                                name="roles[]"
                                value="{{ $role->name }}"
                                class="form-check-input mt-0"
                                {{ in_array($role->name, (array) $assignedRoles, true) ? 'checked' : '' }}
                            >
                            <span class="fw-semibold small text-main">{{ $role->name }}</span>
                        </span>
                        <span class="badge bg-light text-muted extra-small">{{ $role->permissions()->count() }} perms</span>
                    </label>
                @endforeach
            </div>
        </div>

        <div class="card card-box border-0 shadow-sm p-4 mb-4">
            <h5 class="fw-black text-main mb-2">Profile Avatar</h5>
            @if($editing && $user->avatar)
                @php
                    $previewUrl = preg_replace('#^https?://localhost(?::\d+)?(/(?:storage|media-storage)/)#i', '$1', $user->avatar);
                    if ($previewUrl && !preg_match('#^(https?://|data:|/)#i', $previewUrl)) {
                        $previewUrl = '/' . ltrim($previewUrl, '/');
                    }
                @endphp
                <div class="d-flex align-items-center gap-3 mb-3">
                    <img src="{{ $previewUrl }}" alt="{{ $user->name }}" class="rounded-circle object-fit-cover" width="56" height="56">
                    <div class="form-check mb-0">
                        <input class="form-check-input" type="checkbox" name="remove_avatar" value="1" id="removeAvatarCheck">
                        <label class="form-check-label small text-danger" for="removeAvatarCheck">Remove current avatar</label>
                    </div>
                </div>
            @endif
            <label for="userAvatarFile" class="form-label extra-small fw-bold text-uppercase text-muted">Upload Image</label>
            <div class="input-group input-group-sm">
                <input id="userAvatarFile" type="file" name="avatar" class="form-control rounded-start-3" accept="image/jpeg,image/png,image/webp,image/gif">
                <button type="button" class="btn btn-outline-secondary rounded-end-3 d-none" id="userAvatarCropBtn" title="Re-crop selected image">
                    <i class="bi bi-crop"></i>
                </button>
            </div>
            <div id="userAvatarCroppedPreviewWrap" class="mt-2 d-none align-items-center gap-2">
                <img id="userAvatarCroppedPreview" src="" alt="Cropped avatar preview" class="rounded-circle object-fit-cover border" width="44" height="44">
                <span class="extra-small text-success fw-semibold"><i class="bi bi-check-circle me-1"></i>Cropped &amp; ready to save</span>
            </div>
            <div class="form-text extra-small">Max 5 MB. Stored cleanly in Media Storage.</div>
        </div>

        <div class="d-grid gap-2">
            <button type="submit" class="btn btn-primary rounded-pill py-2.5 fw-bold shadow-sm">
                <i class="bi bi-check2-circle me-1" aria-hidden="true"></i> {{ $editing ? 'Update User' : 'Create User' }}
            </button>
            <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary rounded-pill py-2 fw-semibold">Cancel</a>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function () {
    const fileInput = document.getElementById('userAvatarFile');
    const cropBtn = document.getElementById('userAvatarCropBtn');
    const previewWrap = document.getElementById('userAvatarCroppedPreviewWrap');
    const previewImg = document.getElementById('userAvatarCroppedPreview');
    if (!fileInput) return;

    let lastRawFile = null;

    function launchAvatarCrop(sourceFile) {
        if (!window.XivigImageCropper || !sourceFile || !window.XivigImageCropper.isRasterFile(sourceFile)) return;
        window.XivigImageCropper.open({
            source: sourceFile,
            fileName: sourceFile.name,
            title: 'Crop User Avatar',
            subtitle: 'Adjust 1:1 circular framing for this account avatar.',
            aspectRatio: 1,
            circleMask: true,
            maxDimension: 800,
            allowSkip: true,
            confirmLabel: 'Apply Avatar Crop',
            onSkip() {
                if (cropBtn) cropBtn.classList.remove('d-none');
            },
            onConfirm(croppedFile, meta) {
                window.XivigImageCropper.setInputFile(fileInput, croppedFile);
                if (cropBtn) cropBtn.classList.remove('d-none');
                if (previewImg && meta?.dataUrl) {
                    previewImg.src = meta.dataUrl;
                    if (previewWrap) {
                        previewWrap.classList.remove('d-none');
                        previewWrap.classList.add('d-flex');
                    }
                }
            },
        });
    }

    fileInput.addEventListener('change', function () {
        const file = this.files?.[0];
        if (!file) return;
        lastRawFile = file;
        launchAvatarCrop(file);
    });

    if (cropBtn) {
        cropBtn.addEventListener('click', function () {
            const source = lastRawFile || fileInput.files?.[0];
            if (source) launchAvatarCrop(source);
        });
    }
});
</script>
