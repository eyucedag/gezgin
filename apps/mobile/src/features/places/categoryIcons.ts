import {
  Amphora, Backpack, Bed, BedDouble, Beef, Bike, Binoculars, Briefcase, Caravan, Castle, ChefHat, Droplet, Droplets, Footprints, Hammer, HandHeart, HardHat, Home, House, Landmark, MapPin, Mountain, MountainSnow, Palette, PlugZap, Recycle, Scissors, ShoppingBasket, ShowerHead, SoapDispenserDroplet, Sprout, Tent, TentTree, Theater, Toilet, Tractor, Trees, Waves, Wheat, Wifi, Warehouse, Signal, ShieldCheck, LifeBuoy, Fuel, Hospital, Cross, Pill, Shield, ShieldHalf, Flame, Triangle, TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { CATEGORY_DEFS, SUBCATEGORY_DEFS } from '@gezgin/shared';

/** Lucide components for every icon used by the category catalog (kept in sync by a test). */
export const CATALOG_ICONS: Record<string, LucideIcon> = {
  'amphora': Amphora,
  'backpack': Backpack,
  'bed': Bed,
  'bed-double': BedDouble,
  'beef': Beef,
  'bike': Bike,
  'binoculars': Binoculars,
  'briefcase': Briefcase,
  'caravan': Caravan,
  'castle': Castle,
  'chef-hat': ChefHat,
  'droplet': Droplet,
  'droplets': Droplets,
  'footprints': Footprints,
  'hammer': Hammer,
  'hand-heart': HandHeart,
  'hard-hat': HardHat,
  'home': Home,
  'house': House,
  'landmark': Landmark,
  'map-pin': MapPin,
  'mountain': Mountain,
  'mountain-snow': MountainSnow,
  'palette': Palette,
  'plug-zap': PlugZap,
  'recycle': Recycle,
  'scissors': Scissors,
  'shopping-basket': ShoppingBasket,
  'shower-head': ShowerHead,
  'soap-dispenser-droplet': SoapDispenserDroplet,
  'sprout': Sprout,
  'tent': Tent,
  'warehouse': Warehouse,
  'signal': Signal,
  'shield-check': ShieldCheck,
  'life-buoy': LifeBuoy,
  'fuel': Fuel,
  'tent-tree': TentTree,
  'theater': Theater,
  'toilet': Toilet,
  'tractor': Tractor,
  'trees': Trees,
  'waves': Waves,
  'wheat': Wheat,
  'wifi': Wifi,
  'hospital': Hospital,
  'cross': Cross,
  'pill': Pill,
  'shield': Shield,
  'shield-half': ShieldHalf,
  'flame': Flame,
  'triangle': Triangle,
  'triangle-alert': TriangleAlert,
};

export const iconForSubcategory = (slug: string): LucideIcon =>
  CATALOG_ICONS[SUBCATEGORY_DEFS.find((s) => s.slug === slug)?.icon ?? 'map-pin'] ?? MapPin;

export const iconForCategory = (slug: string): LucideIcon =>
  CATALOG_ICONS[CATEGORY_DEFS.find((c) => c.slug === slug)?.icon ?? 'map-pin'] ?? MapPin;
