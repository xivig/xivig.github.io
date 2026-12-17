@extends('layouts.home')
@section('title', 'My Learning — XIVIG Academy')
@section('meta_description', 'Continue your XIVIG Academy courses, track lesson progress, and revisit your learning certificates.')
@section('main_attrs', 'id="main-content" class="landing-body__inner" tabindex="-1"')

@section('content')
<section class="learner-dashboard-main"><div class="container py-5"><div id="courseLearnerDashboardRoot" aria-live="polite"><h1 class="visually-hidden">XIVIG Academy — My Learning</h1><div class="academy-empty"><span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Loading your learning space…</div></div></div></section>
@endsection
