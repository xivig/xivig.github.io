<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

class HtmlSanitizer
{
    /**
     * Allowed HTML tags and permitted attributes per sanitization profile.
     *
     * @var array<string, array<string, array<int, string>>>
     */
    private const PROFILES = [
        'inline' => [
            'strong' => ['class'],
            'em' => ['class'],
            'b' => ['class'],
            'i' => ['class', 'aria-hidden'],
            'span' => ['class'],
            'br' => [],
            'a' => ['href', 'target', 'rel', 'class', 'title'],
        ],
        'banner' => [
            'p' => ['class'],
            'br' => [],
            'strong' => ['class'],
            'em' => ['class'],
            'b' => ['class'],
            'i' => ['class', 'aria-hidden'],
            'u' => [],
            'a' => ['href', 'target', 'rel', 'class', 'title'],
            'div' => ['class'],
            'span' => ['class'],
            'h4' => ['class'],
            'h5' => ['class'],
            'img' => ['src', 'alt', 'class', 'width', 'height'],
            'button' => ['type', 'class'],
        ],
        'prose' => [
            'p' => ['class'],
            'br' => [],
            'hr' => ['class'],
            'h1' => ['id', 'class'],
            'h2' => ['id', 'class'],
            'h3' => ['id', 'class'],
            'h4' => ['id', 'class'],
            'h5' => ['id', 'class'],
            'h6' => ['id', 'class'],
            'strong' => ['class'],
            'em' => ['class'],
            'b' => [],
            'i' => ['class', 'aria-hidden'],
            'u' => [],
            's' => [],
            'del' => [],
            'mark' => ['class'],
            'small' => ['class'],
            'sub' => [],
            'sup' => [],
            'blockquote' => ['class'],
            'pre' => ['class'],
            'code' => ['class'],
            'ul' => ['class'],
            'ol' => ['class', 'start'],
            'li' => ['class'],
            'dl' => [],
            'dt' => [],
            'dd' => [],
            'table' => ['class'],
            'thead' => [],
            'tbody' => [],
            'tfoot' => [],
            'tr' => [],
            'th' => ['colspan', 'rowspan', 'scope', 'class'],
            'td' => ['colspan', 'rowspan', 'class'],
            'figure' => ['class'],
            'figcaption' => ['class'],
            'img' => ['src', 'alt', 'title', 'width', 'height', 'class', 'loading'],
            'a' => ['href', 'target', 'rel', 'title', 'class'],
            'div' => ['class'],
            'span' => ['class'],
        ],
    ];

    /**
     * Elements whose text and children must be completely discarded.
     */
    private const DROP_ELEMENTS = [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'applet',
        'form',
        'input',
        'textarea',
        'select',
        'svg',
        'math',
        'meta',
        'link',
        'base',
    ];

    /**
     * Sanitize HTML strictly against an explicit tag and attribute allowlist.
     */
    public static function sanitize(?string $html, string $profile = 'prose'): string
    {
        $raw = trim((string) $html);
        if ($raw === '') {
            return '';
        }

        $allowed = self::PROFILES[$profile] ?? self::PROFILES['prose'];

        // Preserve literal &copy; entity across DOM parsing for copyright strings.
        $copyToken = '__XV_COPY_ENTITY__';
        $prepared = str_ireplace('&copy;', $copyToken, $raw);

        $doc = new DOMDocument('1.0', 'UTF-8');
        $prevUseErrors = libxml_use_internal_errors(true);

        $wrapped = '<?xml encoding="utf-8" ?><div id="__xv_root__">' . $prepared . '</div>';
        $doc->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($prevUseErrors);

        $root = $doc->getElementById('__xv_root__');
        if (!$root) {
            return e($raw);
        }

        self::cleanNodeChildren($root, $allowed, $doc);

        $output = '';
        foreach ($root->childNodes as $child) {
            $output .= $doc->saveHTML($child);
        }

        $output = str_replace($copyToken, '&copy;', $output);

        return trim($output);
    }

    /**
     * Validate whether a URL is safe for navigation or redirects.
     */
    public static function isSafeUrl(?string $url, bool $allowRelative = true, bool $allowHash = false): bool
    {
        $clean = html_entity_decode(trim((string) $url), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        if ($clean === '' || preg_match('/[\x00-\x1F\x7F]/', $clean)) {
            return false;
        }

        // Disallow protocol-relative URLs (//evil.com)
        if (str_starts_with($clean, '//')) {
            return false;
        }

        if ($allowHash && str_starts_with($clean, '#')) {
            return true;
        }

        if ($allowRelative && str_starts_with($clean, '/')) {
            return true;
        }

        $scheme = strtolower((string) parse_url($clean, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https', 'mailto'], true);
    }

    /**
     * Safely escape closing CDATA markers for XML/RSS feeds.
     */
    public static function cdata(?string $value): string
    {
        return str_replace(']]>', ']]]]><![CDATA[>', (string) $value);
    }

    /**
     * Recursively sanitize child DOM nodes against allowed tags & attributes.
     *
     * @param  array<string, array<int, string>>  $allowed
     */
    private static function cleanNodeChildren(DOMNode $parent, array $allowed, DOMDocument $doc): void
    {
        $children = [];
        foreach ($parent->childNodes as $child) {
            $children[] = $child;
        }

        foreach ($children as $node) {
            if ($node instanceof DOMElement) {
                $tag = strtolower($node->tagName);

                if (in_array($tag, self::DROP_ELEMENTS, true)) {
                    $parent->removeChild($node);
                    continue;
                }

                // Recurse first so disallowed tags that unwrap keep clean children.
                self::cleanNodeChildren($node, $allowed, $doc);

                if (!array_key_exists($tag, $allowed)) {
                    // Unwrap disallowed formatting tags while keeping inner safe nodes.
                    while ($node->firstChild) {
                        $parent->insertBefore($node->firstChild, $node);
                    }
                    $parent->removeChild($node);
                    continue;
                }

                $allowedAttrs = $allowed[$tag];
                $attrsToRemove = [];
                foreach ($node->attributes as $attr) {
                    $attrName = strtolower($attr->nodeName);
                    if (!in_array($attrName, $allowedAttrs, true)) {
                        $attrsToRemove[] = $attr->nodeName;
                        continue;
                    }

                    if ($attrName === 'href' || $attrName === 'src') {
                        $allowRel = $attrName === 'src' || $tag === 'a';
                        $allowHash = $attrName === 'href';
                        if (!self::isSafeUrl($attr->nodeValue, $allowRel, $allowHash)) {
                            $attrsToRemove[] = $attr->nodeName;
                        }
                    } elseif ($attrName === 'target' && !in_array($attr->nodeValue, ['_blank', '_self'], true)) {
                        $attrsToRemove[] = $attr->nodeName;
                    }
                }

                foreach ($attrsToRemove as $attrName) {
                    $node->removeAttribute($attrName);
                }

                if ($tag === 'a' && $node->getAttribute('target') === '_blank') {
                    $node->setAttribute('rel', 'noopener noreferrer');
                }
            } elseif ($node->nodeType === XML_COMMENT_NODE) {
                $parent->removeChild($node);
            }
        }
    }
}
