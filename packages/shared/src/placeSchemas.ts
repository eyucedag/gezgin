import { z } from 'zod';
import { EXTRA_SUBCATEGORIES_MAX, OFFICIAL_SOURCE_KINDS, PLACE_SENSITIVITIES, SOURCE_KINDS, attributesForAll, subcategoryBySlug, type SourceKind } from './catalog';

export const PLACE_LIMITS = { nameMax: 120, descriptionMax: 2000, urlMax: 500, photosMin: 1, photosMax: 5 } as const;

const httpsUrl = z
  .string()
  .trim()
  .max(PLACE_LIMITS.urlMax, 'validation.url.invalid')
  .refine((u) => /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(u), 'validation.url.invalid');

/** Admin "add place" form. The DB re-validates everything (never trust the client). */
export const placeCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'validation.place.nameTooShort').max(PLACE_LIMITS.nameMax, 'validation.place.nameTooLong'),
    subcategory: z.string().refine((s) => subcategoryBySlug(s)?.active === true, 'validation.place.subcategoryRequired'),
    /** Further subcategories besides the primary one (which sets the map icon). */
    extraSubcategories: z
      .array(z.string().refine((s) => subcategoryBySlug(s)?.active === true, 'validation.place.subcategoryRequired'))
      .max(EXTRA_SUBCATEGORIES_MAX, 'validation.place.tooManySubcategories')
      .default([]),
    description: z.string().trim().max(PLACE_LIMITS.descriptionMax, 'validation.place.descriptionTooLong').default(''),
    lng: z.number().min(-180).max(180),
    lat: z.number().min(-90).max(90),
    sensitivity: z.enum(PLACE_SENSITIVITIES).default('public'),
    attributes: z.record(z.string(), z.union([z.string(), z.boolean()])).default({}),
    sourceKind: z.enum(SOURCE_KINDS),
    sourceUrl: z.union([z.literal(''), httpsUrl]).default(''),
  })
  .transform((v) => ({ ...v, extraSubcategories: [...new Set(v.extraSubcategories)].filter((s) => s !== v.subcategory) }))
  .superRefine((v, ctx) => {
    const defs = attributesForAll([v.subcategory, ...v.extraSubcategories]);
    for (const [key, value] of Object.entries(v.attributes)) {
      const def = defs.find((d) => d.key === key);
      if (!def) {
        ctx.addIssue({ code: 'custom', path: ['attributes', key], message: 'validation.place.attributeUnknown' });
        continue;
      }
      const ok =
        def.type === 'boolean'
          ? typeof value === 'boolean'
          : typeof value === 'string' && (def.type === 'enum' ? (def.options ?? []).includes(value) : value.length <= (def.maxLength ?? 120));
      if (!ok) ctx.addIssue({ code: 'custom', path: ['attributes', key], message: 'validation.place.attributeInvalid' });
      if (typeof value === 'string' && def.officialOnlyValues?.includes(value) && !OFFICIAL_SOURCE_KINDS.includes(v.sourceKind as SourceKind)) {
        ctx.addIssue({ code: 'custom', path: ['attributes', key], message: 'validation.place.officialSourceRequired' });
      }
    }
  });
export type PlaceCreateInput = z.input<typeof placeCreateSchema>;
export type PlaceCreateOutput = z.output<typeof placeCreateSchema>;
