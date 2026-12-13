import test from 'node:test';
import assert from 'node:assert/strict';
import {
    slugifyText,
    renderSafeMarkdown,
    loadCmsState,
    promoteScheduledPosts,
    upsertBlogPost,
    deleteBlogPost,
    restorePostRevision,
    upsertAuthor,
    addMediaAsset,
    getCourseProgress,
    toggleCourseEnrollment,
    toggleLessonCompletion,
    submitCourseAssessment,
    upsertCourse,
    deleteCourse,
    updateCourseStatus,
    duplicateCourse,
    upsertInstructor,
    reassignInstructorCourses,
    deleteInstructor,
    upsertCourseEnrollmentRecord,
} from '../../assets/js/core/cms-store.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

test('CMS Markdown renderer escapes XSS payloads and renders safe formatting', () => {
    const html = renderSafeMarkdown('## Release <script>alert(1)</script>\n\n- **Safe** [Link](javascript:alert(2)) & [Docs](https://example.com)');
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(!html.includes('<script>'));
    assert.ok(!html.includes('javascript:alert(2)'));
    assert.ok(html.includes('https://example.com'));
    assert.ok(html.includes('<strong>Safe</strong>'));
});

test('CMS Post CRUD: slug collision rejection, revision snapshot creation, and revision restore', () => {
    const storage = createMemoryStorage();
    const initial = loadCmsState(storage);
    const first = initial.posts[0];

    const created = upsertBlogPost({
        title: 'Custom Post Alpha',
        slug: 'custom-post-alpha',
        category: 'Architecture',
        tags: 'css, vite',
        status: 'draft',
        contentMarkdown: 'Initial body v1',
    }, storage);

    assert.equal(created.slug, 'custom-post-alpha');
    assert.deepEqual(created.tags, ['css', 'vite']);

    assert.throws(() => {
        upsertBlogPost({
            title: 'Duplicate Slug Post',
            slug: first.slug,
            status: 'draft',
            contentMarkdown: 'Should fail',
        }, storage);
    }, /already used/);

    const updated = upsertBlogPost({
        id: created.id,
        title: 'Custom Post Alpha',
        slug: 'custom-post-alpha',
        status: 'published',
        contentMarkdown: 'Edited body v2',
        revisionNote: 'Second draft edit',
    }, storage);

    assert.equal(updated.revisions.length, 1);
    assert.equal(updated.revisions[0].contentMarkdown, 'Initial body v1');

    const restored = restorePostRevision(created.id, updated.revisions[0].id, storage);
    assert.equal(restored.contentMarkdown, 'Initial body v1');

    assert.equal(deleteBlogPost(created.id, storage), true);
    assert.equal(loadCmsState(storage).posts.some((p) => p.id === created.id), false);
});

test('CMS Scheduled posts promote automatically when publish timestamp passes', () => {
    const storage = createMemoryStorage();
    const pastIso = new Date(Date.now() - 60_000).toISOString();
    const futureIso = new Date(Date.now() + 3_600_000).toISOString();

    const due = upsertBlogPost({
        title: 'Past Scheduled Release',
        status: 'scheduled',
        scheduledAt: pastIso,
        contentMarkdown: 'Due content',
    }, storage);

    const upcoming = upsertBlogPost({
        title: 'Future Scheduled Release',
        status: 'scheduled',
        scheduledAt: futureIso,
        contentMarkdown: 'Future content',
    }, storage);

    const promotedCount = promoteScheduledPosts(new Date(), storage);
    assert.ok(promotedCount >= 1);

    const state = loadCmsState(storage);
    assert.equal(state.posts.find((p) => p.id === due.id).status, 'published');
    assert.equal(state.posts.find((p) => p.id === upcoming.id).status, 'scheduled');
});

test('CMS Authors & Media Library store sanitized records and WebP metadata', () => {
    const storage = createMemoryStorage();
    const author = upsertAuthor({ name: 'Jordan Lee', role: 'Staff Editor', bio: 'Systems writer' }, storage);
    assert.ok(author.id.startsWith('auth-'));

    const asset = addMediaAsset({
        title: 'Optimized Hero',
        url: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
        mime: 'image/webp',
        width: 1200,
        height: 675,
        sizeKb: 42,
        optimized: true,
    }, storage);
    assert.equal(asset.optimized, true);
    assert.equal(asset.sizeKb, 42);
    assert.equal(slugifyText('  Hello, World!! 2026  '), 'hello-world-2026');
});

test('LMS Workflow: enrollment toggle, lesson completion, graded quiz, certificate unlock & course/instructor CRUD', () => {
    const storage = createMemoryStorage();
    const inst = upsertInstructor({ name: 'Dr. Nina Patel', specialty: 'Cloud Architecture' }, storage);
    const created = upsertCourse({
        title: 'Zero-Trust Frontend Systems',
        category: 'Security',
        instructorId: inst.id,
        description: 'End-to-end hardening patterns.',
        modules: [{
            id: 'mod-sec-1',
            title: 'Module 1: Security',
            lessons: [
                { id: 'les-sec-1', title: '1.1 CSP & Sanitization', durationMins: 14, type: 'video' },
                { id: 'les-sec-2', title: '1.2 Final Quiz', durationMins: 8, type: 'quiz' },
            ],
        }],
        assessment: {
            passingScore: 70,
            lastScore: null,
            passed: false,
            questions: [
                { id: 'q1', prompt: 'Should untrusted URLs be sanitized?', options: ['Yes', 'No'], correctIndex: 0 },
                { id: 'q2', prompt: 'Should innerHTML accept raw user text?', options: ['No', 'Yes'], correctIndex: 0 },
            ],
        },
    }, storage);

    assert.equal(created.enrolled, true);
    const toggledOff = toggleCourseEnrollment(created.id, storage);
    assert.equal(toggledOff.enrolled, false);
    toggleCourseEnrollment(created.id, storage);

    const step1 = toggleLessonCompletion(created.id, 'les-sec-1', storage);
    assert.equal(step1.progress.completed, 1);
    assert.equal(step1.progress.percent, 50);

    const failAttempt = submitCourseAssessment(created.id, { q1: 1, q2: 1 }, storage);
    assert.equal(failAttempt.score, 0);
    assert.equal(failAttempt.passed, false);
    assert.equal(failAttempt.certificateId, null);

    const passAttempt = submitCourseAssessment(created.id, { q1: 0, q2: 0 }, storage);
    assert.equal(passAttempt.score, 100);
    assert.equal(passAttempt.passed, true);
    assert.ok(passAttempt.certificateId && passAttempt.certificateId.startsWith('CERT-XIV-'));

    const finalState = loadCmsState(storage);
    const finalCourse = finalState.courses.find((c) => c.id === created.id);
    assert.equal(getCourseProgress(finalCourse).percent, 100);
});

test('LMS Admin Backend: Instructor CRUD, course reassignment, safe delete, status toggle & course duplication', () => {
    const storage = createMemoryStorage();

    // Create instructor with full profile fields
    const instA = upsertInstructor({
        name: 'Dr. Aria Chen',
        title: 'Principal Systems Architect',
        email: 'aria.chen@xivig.dev',
        specialty: 'Zero-Trust Frontend',
        status: 'active',
        rating: 4.8,
        studentsCount: 420,
        bio: 'Builds deterministic browser architectures.',
    }, storage);
    assert.ok(instA.id.startsWith('inst-'));
    assert.equal(instA.title, 'Principal Systems Architect');
    assert.equal(instA.email, 'aria.chen@xivig.dev');
    assert.equal(instA.status, 'active');

    // Duplicate instructor name & invalid email validation
    assert.throws(() => upsertInstructor({ name: 'dr. aria chen', specialty: 'Cloud' }, storage), /already exists/);
    assert.throws(() => upsertInstructor({ name: 'Bad Email Faculty', email: 'not-an-email' }, storage), /valid instructor email/);

    // Update instructor profile
    const updatedInst = upsertInstructor({
        id: instA.id,
        name: 'Dr. Aria Chen',
        specialty: 'Security & Architecture',
        status: 'inactive',
        rating: 4.95,
    }, storage);
    assert.equal(updatedInst.status, 'inactive');
    assert.equal(updatedInst.specialty, 'Security & Architecture');

    // Assign course to instA and confirm delete guard triggers without reassignTo
    const ownedCourse = upsertCourse({
        title: 'Scoped Extension Runtime',
        category: 'Application Security',
        instructorId: instA.id,
        status: 'published',
        modules: [{ id: 'm1', title: 'Module 1', lessons: [{ id: 'l1', title: 'Lesson 1', durationMins: 10 }] }],
    }, storage);

    assert.throws(() => deleteInstructor(instA.id, storage), /Reassign/);

    // Duplicate & toggle course status
    const cloned = duplicateCourse(ownedCourse.id, storage);
    assert.equal(cloned.status, 'draft');
    assert.ok(cloned.title.includes('(Copy)'));
    const publishedClone = updateCourseStatus(cloned.id, 'published', storage);
    assert.equal(publishedClone.status, 'published');

    // Reassign courses and delete instA
    const instB = upsertInstructor({ name: 'Prof. Devon Brooks', specialty: 'Cloud CI/CD' }, storage);
    assert.equal(deleteInstructor(instA.id, storage, { reassignTo: instB.id }), true);
    const afterDelete = loadCmsState(storage);
    assert.equal(afterDelete.instructors.some((i) => i.id === instA.id), false);
    assert.equal(afterDelete.courses.find((c) => c.id === ownedCourse.id).instructorId, instB.id);

    // Enrollment course switch updates counts on both source & destination courses
    const enr = upsertCourseEnrollmentRecord({
        name: 'Taylor Reid',
        email: 'taylor@xivig.dev',
        courseId: ownedCourse.id,
        status: 'active',
        progress: 40,
    }, storage);
    upsertCourseEnrollmentRecord({
        ...enr,
        courseId: cloned.id,
        status: 'completed',
        progress: 100,
    }, storage);
    const afterSwitch = loadCmsState(storage);
    assert.equal(afterSwitch.courses.find((c) => c.id === ownedCourse.id).enrolledStudents, 0);
    assert.equal(afterSwitch.courses.find((c) => c.id === cloned.id).enrolledStudents, 1);

    // Explicit reassignInstructorCourses + deleteCourse cleanup
    const moved = reassignInstructorCourses(instB.id, 'inst-1', storage);
    assert.ok(moved >= 2);
    assert.equal(deleteCourse(cloned.id, storage), true);
    assert.equal(loadCmsState(storage).enrollments.some((e) => e.id === enr.id), false);
});
