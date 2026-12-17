@extends('errors.layout')

@section('code', '429')
@section('title', 'Too Many Requests')
@section('icon', 'bi-speedometer')
@section('icon_bg', 'rgba(245, 165, 36, 0.14)')
@section('icon_color', '#d97706')
@section('heading', 'Slow Down a Moment')
@section('message', 'Too many requests were received from your connection in a short window. Please wait a minute and retry.')
