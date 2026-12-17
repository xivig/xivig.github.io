@extends('errors.layout')

@section('code', '500')
@section('title', 'Server Error')
@section('icon', 'bi-bug')
@section('icon_bg', 'rgba(239, 90, 111, 0.14)')
@section('icon_color', '#dc2626')
@section('heading', 'Unexpected Server Error')
@section('message', 'Something went wrong while processing your request. Our team has been notified via the application logs.')
