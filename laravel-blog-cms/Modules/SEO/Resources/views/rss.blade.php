<?= '<?xml version="1.0" encoding="UTF-8"?>' ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
    <channel>
        <title>{{ \App\Models\Setting::getValue('site_name', 'Enterprise Laravel Blog CMS') }}</title>
        <link>{{ url('/') }}</link>
        <description>Production-ready modular blog CMS</description>
        <language>en-US</language>
        <lastBuildDate>{{ now()->toRssString() }}</lastBuildDate>
        @foreach($posts as $post)
            <item>
                <title>{{ $post->title }}</title>
                <link>{{ url('/posts/' . $post->slug) }}</link>
                <guid>{{ url('/posts/' . $post->slug) }}</guid>
                <description><![CDATA[{!! \App\Support\HtmlSanitizer::cdata($post->excerpt) !!}]]></description>
                <pubDate>{{ $post->published_at ? $post->published_at->toRssString() : $post->created_at->toRssString() }}</pubDate>
            </item>
        @endforeach
    </channel>
</rss>
