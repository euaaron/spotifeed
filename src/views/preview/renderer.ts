import { SpotifyCurrentSong } from '../../services/spotifyService';
import { truncateText } from '../../utils/text';
import { escapeXml } from '../../utils/xml';
import { variantStyles } from './variantStyles';

export type PreviewOptions = {
    variant?: string;
    remPx?: number;
    approxCharWidth?: number;
};

export function renderNowPlayingPreview(song: SpotifyCurrentSong, opts: PreviewOptions = {}): string {
    const variant = opts.variant ?? 'default';
    const remPx = opts.remPx ?? 16;
    const style = variantStyles[variant] ?? variantStyles['default'];

    const innerPaddingPx = (style.innerPaddingRem ?? 0.25) * remPx;
    const paddingRightPx = (style.paddingRightRem ?? 1.5) * remPx;
    const maxWidthPx = (style.maxWidthRem ?? 24) * remPx;
    const approxCharWidth = opts.approxCharWidth ?? 7;
    const svgHeight = 50;

    const title = song.title ?? '';
    const artistsText = (song.artists ?? []).map((a) => a.name).join(', ');

    // image size fits inside svgHeight minus vertical inner padding
    const imgSize = Math.max(0, svgHeight - 2 * innerPaddingPx);
    const gapBetweenImageAndText = style.gapBetweenImageAndText ?? 10;
    const paddingLeft = innerPaddingPx;
    const leftOffset = paddingLeft + imgSize + gapBetweenImageAndText;

    const titleWidthPx = title.length * approxCharWidth;
    const artistsWidthPx = artistsText.length * approxCharWidth;
    const contentTextWidthPx = Math.max(titleWidthPx, artistsWidthPx);

    const desiredWidth = leftOffset + contentTextWidthPx + paddingRightPx;
    const svgWidth = Math.max(0, Math.min(desiredWidth, maxWidthPx));

    const availableTextWidth = Math.max(0, svgWidth - leftOffset - paddingRightPx);

    const titleTruncated = truncateText(title, availableTextWidth, approxCharWidth);
    const artistsTruncated = truncateText(artistsText, availableTextWidth, approxCharWidth);

    const titleEsc = escapeXml(titleTruncated);
    const artistsEsc = escapeXml(artistsTruncated);

    const { album, links } = song;

    // Badge corner radius handling: 'half' => svgHeight/2, number => rem value
    let badgeRxPx: number;
    if (style.badgeRx === 'half') badgeRxPx = Math.floor(svgHeight / 2);
    else badgeRxPx = ((typeof style.badgeRx === 'number' ? style.badgeRx : 0.5) * remPx);

    const imageShape = style.imageShape ?? 'rounded';

    const clipPath = imageShape === 'circle'
        ? `
            <clipPath id="rounded-left">
                <circle cx="${paddingLeft + imgSize / 2}" cy="${innerPaddingPx + imgSize / 2}" r="${imgSize / 2}" />
            </clipPath>
        `
        : `
            <clipPath id="rounded-left">
                <rect x="${paddingLeft}" y="${innerPaddingPx}" width="${imgSize}" height="${imgSize}" rx="${(style.imageRxRem ?? 0.5) * remPx}" ry="${(style.imageRxRem ?? 0.5) * remPx}" />
            </clipPath>
        `;

    const imageSvg = album && album.art
        ? `<image href="${escapeXml(album.art)}" x="${paddingLeft}" y="${innerPaddingPx}" width="${imgSize}" height="${imgSize}" clip-path="url(#rounded-left)" />`
        : '';

    const linkOpen = links && links.href ? `<a href="${escapeXml(links.href)}" target="_blank" rel="noopener noreferrer">` : '';
    const linkClose = links && links.href ? `</a>` : '';

    return `
        <svg width="${svgWidth}px" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
            <defs>
                ${clipPath}
            </defs>
            <rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" fill="#010101" rx="${badgeRxPx}" ry="${badgeRxPx}"/>
            ${linkOpen}
            ${imageSvg}
            ${linkClose}
            <text x="${leftOffset}" y="20" font-family="Arial" font-size="14" fill="#5c96e2" font-weight="bold">${titleEsc}</text>
            <text x="${leftOffset}" y="36" font-family="Arial" font-size="10" fill="white">${artistsEsc}</text>
            <rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" fill="none" rx="${badgeRxPx}" ry="${badgeRxPx}" stroke-width="1" stroke="#282a36"/>
        </svg>
    `;
}
