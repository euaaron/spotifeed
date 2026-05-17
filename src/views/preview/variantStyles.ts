export type VariantStyle = {
    innerPaddingRem: number; // rem
    paddingRightRem: number; // rem
    maxWidthRem?: number; // rem
    imageShape: 'circle' | 'rounded' | 'square';
    imageRxRem?: number; // rem (used when imageShape is 'rounded')
    badgeRx?: 'half' | number; // 'half' means svgHeight/2, otherwise rem value
    gapBetweenImageAndText?: number; // px
};

export const variantStyles: Record<string, VariantStyle> = {
    default: {
        innerPaddingRem: 0.25,
        paddingRightRem: 1.5,
        maxWidthRem: 24,
        imageShape: 'rounded',
        imageRxRem: 0.5,
        badgeRx: 0.5,
        gapBetweenImageAndText: 10,
    },
    rounded: {
        innerPaddingRem: 0.25,
        paddingRightRem: 1.5,
        maxWidthRem: 24,
        imageShape: 'circle',
        badgeRx: 'half',
        gapBetweenImageAndText: 10,
    },
    compact: {
        innerPaddingRem: 0,
        paddingRightRem: 1.5,
        maxWidthRem: 24,
        imageShape: 'square',
        imageRxRem: 0,
        badgeRx: 0,
        gapBetweenImageAndText: 8,
    },
};
