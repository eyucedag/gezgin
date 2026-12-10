-- Travel types: bus, plane and sea (ferry/boat) (owner request, 2026-12-10). Values only; save_route_v2 already takes any route_mode.
alter type public.route_mode add value if not exists 'bus';
alter type public.route_mode add value if not exists 'plane';
alter type public.route_mode add value if not exists 'ferry';
