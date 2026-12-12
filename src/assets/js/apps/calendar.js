/**
 * XIVIG Interactive Calendar App
 * FullCalendar Month/Week/Day/List views, drag-and-drop, persistent event creation & recurring series.
 */
import * as bootstrap from 'bootstrap';
import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import bootstrap5Plugin from '@fullcalendar/bootstrap5';
import NotificationService from '../components/sweet-alert.js';
import { escapeHtml } from '../core/security.js';
import { initRoundedSelects } from '../core/rounded-select.js';
import {
    loadAppsState,
    expandRecurringEvents,
    upsertCalendarEvent,
    deleteCalendarEvent,
} from '../core/apps-store.js';

const CATEGORY_CLASS = {
    work: 'fc-event-indigo',
    meeting: 'fc-event-cyan',
    release: 'fc-event-purple',
    urgent: 'fc-event-danger',
    personal: 'fc-event-success',
};

export const initCalendarApp = () => {
    const calendarEl = document.getElementById('calendar');
    const containerEl = document.getElementById('external-events');
    if (!calendarEl) return;

    let activeCategories = new Set(['work', 'meeting', 'release', 'urgent', 'personal']);
    let calendar = null;

    const getVisibleEvents = () => {
        const state = loadAppsState();
        return expandRecurringEvents(state.calendarEvents)
            .filter((ev) => activeCategories.has(ev.category))
            .map((ev) => ({
                id: ev.id,
                title: ev.recurrence && ev.recurrence !== 'none' ? `${ev.title} (${ev.recurrence})` : ev.title,
                start: ev.start,
                end: ev.end,
                className: CATEGORY_CLASS[ev.category] || 'fc-event-indigo',
                extendedProps: {
                    sourceId: ev.sourceId,
                    category: ev.category,
                    recurrence: ev.recurrence,
                    description: ev.description,
                },
            }));
    };

    const refreshCalendar = () => {
        if (!calendar) return;
        calendar.removeAllEvents();
        calendar.addEventSource(getVisibleEvents());
    };

    if (containerEl) {
        new Draggable(containerEl, {
            itemSelector: '.fc-event',
            eventData: (eventEl) => ({
                title: eventEl.innerText.trim(),
                className: CATEGORY_CLASS[eventEl.getAttribute('data-category')] || 'fc-event-indigo',
                extendedProps: { category: eventEl.getAttribute('data-category') || 'work' },
            }),
        });
    }

    calendar = new Calendar(calendarEl, {
        plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, bootstrap5Plugin],
        themeSystem: 'bootstrap5',
        initialView: 'dayGridMonth',
        editable: true,
        droppable: true,
        selectable: true,
        height: 'auto',
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
        },
        events: getVisibleEvents(),
        select: (info) => {
            const dateInput = document.getElementById('modalEventDate');
            if (dateInput) dateInput.value = info.startStr.slice(0, 10);
            const modalEl = document.getElementById('createEventModal');
            if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
        },
        eventReceive: (info) => {
            try {
                upsertCalendarEvent({
                    title: info.event.title,
                    category: info.event.extendedProps?.category || 'work',
                    start: info.event.start?.toISOString() || new Date().toISOString(),
                    recurrence: 'none',
                });
                info.event.remove();
                refreshCalendar();
                NotificationService.toast(`Scheduled "${info.event.title}".`, 'success');
            } catch {
                info.revert();
            }
        },
        eventDrop: (info) => {
            const srcId = info.event.extendedProps?.sourceId || info.event.id;
            const state = loadAppsState();
            const existing = state.calendarEvents.find((e) => e.id === srcId);
            if (!existing) return;
            upsertCalendarEvent({
                ...existing,
                start: info.event.start?.toISOString() || existing.start,
                end: info.event.end?.toISOString() || existing.end,
            });
            refreshCalendar();
            NotificationService.toast('Event time updated.', 'success');
        },
        eventClick: async (info) => {
            const props = info.event.extendedProps || {};
            const res = await NotificationService.confirm(
                escapeHtml(info.event.title),
                `${escapeHtml(props.description || 'Calendar event')}${props.recurrence && props.recurrence !== 'none' ? ` (Repeats ${props.recurrence})` : ''} — Delete this event series?`
            );
            if (res?.isConfirmed) {
                deleteCalendarEvent(props.sourceId || info.event.id);
                refreshCalendar();
                NotificationService.toast('Event removed from calendar.', 'success');
            }
        },
    });

    calendar.render();

    document.querySelectorAll('.calendar-category-filter').forEach((chk) => {
        chk.addEventListener('change', () => {
            activeCategories = new Set(
                Array.from(document.querySelectorAll('.calendar-category-filter:checked')).map((c) => c.value)
            );
            refreshCalendar();
        });
    });

    const primaryAction = document.getElementById('pagePrimaryActionBtn');
    const modalEl = document.getElementById('createEventModal');
    if (primaryAction && modalEl) {
        primaryAction.dataset.pageActionHandled = 'true';
        primaryAction.addEventListener('click', () => {
            const dInput = document.getElementById('modalEventDate');
            if (dInput && !dInput.value) dInput.value = new Date().toISOString().slice(0, 10);
            bootstrap.Modal.getOrCreateInstance(modalEl).show();
        });
    }

    const recSelect = document.getElementById('modalEventRecurrence');
    const occWrap = document.getElementById('modalEventOccWrap');
    recSelect?.addEventListener('change', () => {
        if (occWrap) occWrap.classList.toggle('d-none', recSelect.value === 'none');
    });

    const form = document.getElementById('createEventForm');
    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
            const title = document.getElementById('modalEventTitle')?.value;
            const dateStr = document.getElementById('modalEventDate')?.value || new Date().toISOString().slice(0, 10);
            const timeStr = document.getElementById('modalEventTime')?.value || '10:00';
            const cat = document.getElementById('modalEventCategory')?.value || 'work';
            const rec = recSelect?.value || 'none';
            const occ = Number(document.getElementById('modalEventOccurrences')?.value || 4);
            const desc = document.getElementById('modalEventDesc')?.value || '';

            const startDt = new Date(`${dateStr}T${timeStr}:00`);
            const saved = upsertCalendarEvent({
                title,
                category: cat,
                start: startDt.toISOString(),
                recurrence: rec,
                occurrences: occ,
                description: desc,
            });
            refreshCalendar();
            if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).hide();
            form.reset();
            if (occWrap) occWrap.classList.add('d-none');
            NotificationService.toast(`Event "${saved.title}" scheduled (${saved.recurrence}).`, 'success');
        } catch (err) {
            NotificationService.toast(err.message || 'Could not save event.', 'error');
        }
    });

    initRoundedSelects(document);
};
