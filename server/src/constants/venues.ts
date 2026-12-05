export const VERIFIED_TIET_VENUES = [
  'Central Open Space (COS) Benches',
  'Central Library 2nd Floor Reading Hall',
  'Sports Complex Courts',
  'Nescafe Lawn Amphitheatre',
  'Main Gate Fountain Steps',
  'Student Activity Centre (SAC)',
] as const;

export type VerifiedVenue = (typeof VERIFIED_TIET_VENUES)[number];

export const EVENT_CATEGORIES = [
  'Coffee & Conversations',
  'Study Groups',
  'Sports',
  'Walking Groups',
  'Cultural',
  'Gaming',
  'Food Outings',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
