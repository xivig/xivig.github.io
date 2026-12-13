import test from 'node:test';
import assert from 'node:assert/strict';
import {
    loadAppsState,
    expandRecurringEvents,
    upsertCalendarEvent,
    deleteCalendarEvent,
    sendChatMessage,
    setChatUnreadCount,
    createChatThread,
    moveKanbanTask,
    upsertKanbanTask,
    deleteKanbanTask,
    upsertTaskItem,
    addSubtaskItem,
    toggleSubtaskItem,
    getDueTaskReminders,
    createFileFolder,
    uploadFileAsset,
    renameFileAsset,
    moveFileAsset,
    deleteFileAsset,
    sendMailMessage,
    toggleEmailRead,
    toggleEmailStar,
    moveEmailsToFolder,
    getProjectProgress,
    parseBudgetNumber,
    formatBudgetCurrency,
    upsertProjectRecord,
    updateProjectStatus,
    toggleProjectMilestone,
    addProjectMilestone,
    deleteProjectMilestone,
    addProjectActivityNote,
    duplicateProjectRecord,
    deleteProjectRecord,
    upsertUserAccount,
    toggleUserAccountStatus,
    sendUserInvitation,
    acceptUserInvitation,
    triggerNewDeployment,
    rollbackToDeployment,
} from '../../assets/js/core/apps-store.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

test('Section F Calendar: event CRUD and recurring daily/weekly/monthly expansion', () => {
    const storage = createMemoryStorage();
    const ev = upsertCalendarEvent({
        title: 'Sprint Standup',
        category: 'work',
        start: '2026-12-01T10:00:00.000Z',
        recurrence: 'weekly',
        occurrences: 4,
    }, storage);
    const expanded = expandRecurringEvents([ev]);
    assert.equal(expanded.length, 4);
    assert.equal(deleteCalendarEvent(expanded[2].id, storage), true);
});

test('Section F Chat & Mailbox: threads, attachments, unread state, star & folders', () => {
    const storage = createMemoryStorage();
    const thread = createChatThread('Nina Ops', 'DevOps', storage);
    const msg = sendChatMessage(thread.id, {
        text: 'Pipeline passed',
        attachment: { name: 'build.log', sizeKb: 14, mime: 'text/plain', url: '' },
    }, storage);
    assert.equal(msg.attachment.name, 'build.log');
    setChatUnreadCount(thread.id, 3, storage);
    assert.equal(loadAppsState(storage).chats.find((c) => c.id === thread.id).unreadCount, 3);

    const mail = sendMailMessage({ to: 'qa@xivig.dev', subject: 'Release Ready', body: 'Deploy approved' }, storage);
    assert.equal(mail.folder, 'sent');
    toggleEmailRead(mail.id, true, storage);
    assert.equal(loadAppsState(storage).emails.find((e) => e.id === mail.id).unread, true);
    toggleEmailStar(mail.id, storage);
    assert.equal(loadAppsState(storage).emails.find((e) => e.id === mail.id).starred, true);
    assert.equal(moveEmailsToFolder([mail.id], 'archive', storage), 1);
});

test('Section F Kanban & Tasks: swimlanes, subtasks & active reminders', () => {
    const storage = createMemoryStorage();
    const kb = upsertKanbanTask({ title: 'Edge Cache Rule', swimlane: 'Operations', priority: 'Urgent', assignee: 'Marcus Architect' }, storage);
    moveKanbanTask(kb.id, 'review', 'Security', storage);
    const moved = loadAppsState(storage).kanbanTasks.find((x) => x.id === kb.id);
    assert.equal(moved.status, 'review');
    assert.equal(moved.swimlane, 'Security');
    assert.equal(deleteKanbanTask(kb.id, storage), true);

    const task = upsertTaskItem({
        title: 'Security Checklist',
        priority: 'High',
        dueDate: '2026-12-10',
        reminderAt: '2020-01-01T08:00',
    }, storage);
    const withSub = addSubtaskItem(task.id, 'Verify CSP headers', storage);
    assert.equal(withSub.subtasks.length, 1);
    const toggled = toggleSubtaskItem(task.id, withSub.subtasks[0].id, storage);
    assert.equal(toggled.subtasks[0].done, true);
    const due = getDueTaskReminders(new Date(), storage);
    assert.ok(due.some((t) => t.id === task.id));
});

test('Section F File Manager: folders, upload, rename, move & delete', () => {
    const storage = createMemoryStorage();
    createFileFolder('Security Docs', storage);
    const f = uploadFileAsset({ name: 'audit.json', folder: 'Home', type: 'code', sizeKb: 9, content: '{}' }, storage);
    renameFileAsset(f.id, 'audit-final.json', storage);
    moveFileAsset(f.id, 'Security Docs', storage);
    const cur = loadAppsState(storage).files.find((x) => x.id === f.id);
    assert.equal(cur.name, 'audit-final.json');
    assert.equal(cur.folder, 'Security Docs');
    assert.equal(deleteFileAsset(f.id, storage), true);
});

test('Section F Projects, Users & Deployments: milestones, RBAC invites, build logs & rollback', () => {
    const storage = createMemoryStorage();
    assert.equal(loadAppsState(storage).projects.length, 6);
    assert.equal(parseBudgetNumber('$72,500'), 72500);
    assert.equal(formatBudgetCurrency(72500), '$72,500');

    const prj = upsertProjectRecord({
        name: 'Zero Downtime Upgrade',
        client: 'Internal',
        priority: 'Critical',
        category: 'Infrastructure',
        budget: '$40,000',
        spent: 16000,
        milestones: [{ id: 'm1', title: 'Spec', done: true }, { id: 'm2', title: 'Ship', done: false }],
    }, storage);
    assert.equal(getProjectProgress(prj).percent, 50);
    addProjectMilestone(prj.id, 'Sign-off', '2026-12-30', storage);
    const mRes = toggleProjectMilestone(prj.id, 'm2', storage);
    assert.equal(mRes.progress.completed, 2);
    updateProjectStatus(prj.id, 'At Risk', storage);
    assert.equal(loadAppsState(storage).projects.find((p) => p.id === prj.id).status, 'At Risk');
    addProjectActivityNote(prj.id, 'Flagged dependency freeze window.', 'Alex Carter', storage);
    assert.equal(loadAppsState(storage).projects.find((p) => p.id === prj.id).activity[0].author, 'Alex Carter');
    const cloned = duplicateProjectRecord(prj.id, storage);
    assert.ok(cloned.name.includes('(Copy)'));
    assert.equal(cloned.status, 'Planned');
    deleteProjectMilestone(prj.id, 'm1', storage);
    assert.equal(loadAppsState(storage).projects.find((p) => p.id === prj.id).milestones.length, 2);
    deleteProjectRecord(cloned.id, storage);
    assert.equal(loadAppsState(storage).projects.some((p) => p.id === cloned.id), false);

    const inv = sendUserInvitation('new.dev@xivig.dev', 'developer', storage);
    const acceptedUser = acceptUserInvitation(inv.id, storage);
    assert.equal(acceptedUser.role, 'developer');
    assert.equal(acceptedUser.status, 'Active');
    toggleUserAccountStatus(acceptedUser.id, storage);
    assert.equal(loadAppsState(storage).users.find((u) => u.id === acceptedUser.id).status, 'Suspended');
    const customUser = upsertUserAccount({ id: acceptedUser.id, name: acceptedUser.name, email: acceptedUser.email, role: 'admin', permissions: ['read', 'deploy'] }, storage);
    assert.deepEqual(customUser.permissions, ['read', 'deploy']);

    const build = triggerNewDeployment({ version: 'v2.5.0', environment: 'production', branch: 'main' }, storage);
    assert.equal(build.status, 'succeeded');
    assert.ok(build.logs.length >= 2);
    const rb = rollbackToDeployment('dep-239', storage);
    assert.ok(rb.version.includes('Rollback'));
    assert.equal(loadAppsState(storage).releases[0].tag, 'Rollback Snapshot');
});
