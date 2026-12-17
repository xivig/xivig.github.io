@extends('errors.layout')

@section('code', '403')
@section('title', 'Access Denied')
@section('icon', 'bi-shield-lock')
@section('icon_bg', 'rgba(239, 90, 111, 0.14)')
@section('icon_color', '#dc2626')
@section('heading', 'Access Denied')
@section('message')
    {{ $exception?->getMessage() ?: 'You do not have permission to access this resource or perform this action.' }}
@endsection
