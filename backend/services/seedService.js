import { Category } from '../models/Category.js';

export const DEFAULT_CATEGORIES = [
  {
    name: 'Weddings',
    slug: 'weddings',
    description: 'Luxury ceremonies, receptions, destination weddings, and curated bridal showcases.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Birthdays',
    slug: 'birthdays',
    description: 'Milestone celebrations, private rooftop soirées, and bespoke themed parties.',
    image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Corporate Events',
    slug: 'corporate-events',
    description: 'Executive summits, product launches, team offsites, and leadership galas.',
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Concerts',
    slug: 'concerts',
    description: 'Live music tours, arena performances, acoustic sessions, and DJ nights.',
    image: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'College Events',
    slug: 'college-events',
    description: 'Campus fests, hackathons, cultural nights, and inter-university competitions.',
    image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Conferences',
    slug: 'conferences',
    description: 'Tech keynotes, industry symposiums, founder panels, and networking forums.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Festivals',
    slug: 'festivals',
    description: 'Food carnivals, cultural parades, art fairs, and multi-day outdoor festivals.',
    image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Workshops',
    slug: 'workshops',
    description: 'Hands-on masterclasses, design sprints, coding bootcamps, and creative labs.',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Sports Events',
    slug: 'sports-events',
    description: 'City marathons, esports tournaments, championship matches, and fitness challenges.',
    image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80',
  },
];

export const ensureDefaultCategories = async () => {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
  }
};
