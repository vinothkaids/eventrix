import crypto from 'crypto';
import { Category } from '../models/Category.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';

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

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
};

const buildSampleEvents = () => [
  {
    title: 'Horizon AI & Cloud Architecture Summit 2026',
    description:
      'Join 1,500+ engineering leaders, AI architects, and startup founders for two days of live system design deep-dives, keynote panels, and hands-on cloud showcases.',
    categorySlug: 'conferences',
    bannerImage:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(10),
    startTime: '09:30',
    endTime: '18:00',
    location: 'BIEC Convention Center, Bengaluru',
    ticketPrice: 1499,
    capacity: 400,
    availableSeats: 342,
    bookingsCount: 58,
    isFeatured: true,
    averageRating: 4.9,
    reviewsCount: 18,
  },
  {
    title: 'Midnight Echoes: Indie & Electronic Arena Night',
    description:
      'An unforgettable open-air concert featuring synchronized laser visuals, live synth sets, and headline indie electronic performances under the stars.',
    categorySlug: 'concerts',
    bannerImage:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(14),
    startTime: '19:00',
    endTime: '23:30',
    location: 'Jio World Garden, Mumbai',
    ticketPrice: 1299,
    capacity: 800,
    availableSeats: 620,
    bookingsCount: 180,
    isFeatured: true,
    averageRating: 4.8,
    reviewsCount: 34,
  },
  {
    title: 'Full-Stack React & Scalable Systems Bootcamp',
    description:
      'An intensive weekend workshop covering modern React patterns, REST API security, MongoDB indexing, and production cloud deployments with live code reviews.',
    categorySlug: 'workshops',
    bannerImage:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(7),
    startTime: '10:00',
    endTime: '16:30',
    location: 'T-Hub Innovation Campus, Hyderabad',
    ticketPrice: 0,
    capacity: 120,
    availableSeats: 74,
    bookingsCount: 46,
    isFeatured: true,
    averageRating: 4.7,
    reviewsCount: 22,
  },
  {
    title: 'Royal Heritage Bridal & Destination Wedding Expo',
    description:
      'Discover bespoke couture designers, luxury destination venues, floral stylists, and curated wedding planners all under one grand roof.',
    categorySlug: 'weddings',
    bannerImage:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(19),
    startTime: '11:00',
    endTime: '20:00',
    location: 'Rambagh Palace Lawns, Jaipur',
    ticketPrice: 499,
    capacity: 300,
    availableSeats: 245,
    bookingsCount: 55,
    isFeatured: false,
    averageRating: 4.8,
    reviewsCount: 11,
  },
  {
    title: 'Skyline Neon Rooftop Birthday & Social Soirée',
    description:
      'Curated milestone celebration showcase featuring live mixology stations, acoustic jazz sets, custom dessert bars, and skyline photography booths.',
    categorySlug: 'birthdays',
    bannerImage:
      'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(12),
    startTime: '20:00',
    endTime: '23:45',
    location: 'The Oberoi Rooftop, New Delhi',
    ticketPrice: 799,
    capacity: 150,
    availableSeats: 112,
    bookingsCount: 38,
    isFeatured: false,
    averageRating: 4.6,
    reviewsCount: 9,
  },
  {
    title: 'Enterprise SaaS Founders & Leadership Gala',
    description:
      'An invitation-style corporate networking evening bringing together product executives, B2B founders, and venture partners for roundtable discussions and dinner.',
    categorySlug: 'corporate-events',
    bannerImage:
      'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(22),
    startTime: '18:30',
    endTime: '22:30',
    location: 'ITC Grand Chola, Chennai',
    ticketPrice: 2499,
    capacity: 220,
    availableSeats: 185,
    bookingsCount: 35,
    isFeatured: false,
    averageRating: 4.9,
    reviewsCount: 14,
  },
  {
    title: 'Ignite 2026: National Inter-College Tech & Cultural Fest',
    description:
      '36-hour campus hackathon, robotics arena, battle of bands, and startup pitch finals open to students and developers across universities.',
    categorySlug: 'college-events',
    bannerImage:
      'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(16),
    startTime: '09:00',
    endTime: '21:00',
    location: 'COEP Technological Campus, Pune',
    ticketPrice: 0,
    capacity: 1000,
    availableSeats: 710,
    bookingsCount: 290,
    isFeatured: false,
    averageRating: 4.7,
    reviewsCount: 41,
  },
  {
    title: 'Coastal Sunset Food, Art & Lantern Festival',
    description:
      'Three-day beachfront carnival celebrating artisan street cuisine, independent ceramic artists, fire dancers, and acoustic sunset stages.',
    categorySlug: 'festivals',
    bannerImage:
      'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(28),
    startTime: '16:00',
    endTime: '23:00',
    location: 'Vagator Hilltop Arena, Goa',
    ticketPrice: 699,
    capacity: 600,
    availableSeats: 430,
    bookingsCount: 170,
    isFeatured: false,
    averageRating: 4.8,
    reviewsCount: 27,
  },
  {
    title: 'Bengaluru Dawn 10K Marathon & Fitness Challenge',
    description:
      'Certified 10K and 5K timed city run through Cubbon Park avenues with hydration zones, finisher medals, and post-race recovery lounge.',
    categorySlug: 'sports-events',
    bannerImage:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(25),
    startTime: '05:30',
    endTime: '10:30',
    location: 'Kanteerava Stadium, Bengaluru',
    ticketPrice: 599,
    capacity: 1200,
    availableSeats: 890,
    bookingsCount: 310,
    isFeatured: false,
    averageRating: 4.9,
    reviewsCount: 52,
  },
  {
    title: 'Design Systems & Product Craft Masterclass',
    description:
      'Practical full-day workshop on Figma tokens, accessible UI engineering, micro-interactions, and scaling design systems across product squads.',
    categorySlug: 'workshops',
    bannerImage:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(31),
    startTime: '10:00',
    endTime: '17:00',
    location: 'WeWork Galaxy, Bengaluru',
    ticketPrice: 899,
    capacity: 90,
    availableSeats: 62,
    bookingsCount: 28,
    isFeatured: false,
    averageRating: 4.7,
    reviewsCount: 12,
  },
  {
    title: 'Symphony Unplugged: Candlelight Acoustic Concert',
    description:
      'Intimate chamber ensemble and contemporary vocalists performing acoustic reinterpretations surrounded by warm ambient candlelight.',
    categorySlug: 'concerts',
    bannerImage:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(34),
    startTime: '19:30',
    endTime: '22:00',
    location: 'Royal Opera House, Mumbai',
    ticketPrice: 1799,
    capacity: 350,
    availableSeats: 210,
    bookingsCount: 140,
    isFeatured: false,
    averageRating: 4.9,
    reviewsCount: 31,
  },
  {
    title: 'Open Source Builders & Cloud Native Meetup',
    description:
      'Free community evening featuring lightning talks on Kubernetes, observability, and developer productivity followed by pizza and networking.',
    categorySlug: 'conferences',
    bannerImage:
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(9),
    startTime: '17:30',
    endTime: '20:30',
    location: 'Koramangala 4th Block, Bengaluru',
    ticketPrice: 0,
    capacity: 180,
    availableSeats: 95,
    bookingsCount: 85,
    isFeatured: false,
    averageRating: 4.8,
    reviewsCount: 19,
  },
];

export const ensureDefaultCategories = async () => {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
  }
};

export const ensureDefaultEvents = async ({ forceMissing = false } = {}) => {
  const existingCount = await Event.countDocuments();
  if (existingCount > 0 && !forceMissing) {
    return { seeded: 0 };
  }

  await ensureDefaultCategories();
  const categories = await Category.find().lean();
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c._id]));

  let organizer = await User.findOne({ email: 'organizer@eventrix.app' });
  if (!organizer) {
    organizer = await User.create({
      name: 'Eventrix Curated Studio',
      email: 'organizer@eventrix.app',
      phone: '+919000000001',
      password: crypto.randomBytes(32).toString('hex'),
      role: 'organizer',
      organizationName: 'Eventrix Curated Studio',
      bio: 'Official curated experiences and flagship summits hosted on Eventrix.',
      accountStatus: 'active',
    });
  }

  const samples = buildSampleEvents();
  const existingTitles = forceMissing
    ? new Set((await Event.find().select('title').lean()).map((e) => e.title))
    : new Set();

  const docsToInsert = samples
    .filter((item) => !existingTitles.has(item.title))
    .map(({ categorySlug, ...rest }) => {
      const catId = categoryBySlug.get(categorySlug) || categories[0]?._id;
      return {
        ...rest,
        category: catId,
        organizer: organizer._id,
        status: 'published',
      };
    })
    .filter((doc) => Boolean(doc.category));

  if (docsToInsert.length === 0) {
    return { seeded: 0 };
  }

  await Event.insertMany(docsToInsert);
  return { seeded: docsToInsert.length };
};
