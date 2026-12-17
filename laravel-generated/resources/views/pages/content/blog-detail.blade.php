@extends('layouts.home')
@section('title', 'XIVIG Journal — Article')
@section('meta_description', 'Read the latest ideas and practical guides from the XIVIG journal.')
@section('main_attrs', 'id="main-content" class="landing-body__inner" tabindex="-1"')

@section('content')
<div id="publicBlogArticleRoot" aria-live="polite"><div class="container py-5"><h1 class="display-5 fw-black text-dark mb-2">XIVIG Journal Article</h1><div class="journal-home-loading">Loading article…</div></div></div>
@endsection
