// Placeholder catalog for the landing page.
// It is only shown while the backend has no published courses at all, so the
// page does not look empty during development. As soon as one real course is
// published, the landing page shows the real catalog and ignores this file.
// The samples have no instructor, rating or student numbers on purpose.

export const sampleCategories = [
  { id: 'sample-pottery', name: 'Pottery', slug: 'pottery' },
  { id: 'sample-crochet', name: 'Crochet & Knitting', slug: 'crochet-knitting' },
  { id: 'sample-embroidery', name: 'Embroidery', slug: 'embroidery' },
  { id: 'sample-macrame', name: 'Macramé', slug: 'macrame' },
  { id: 'sample-candles', name: 'Candle Making', slug: 'candle-making' },
  { id: 'sample-jewelry', name: 'Jewelry', slug: 'jewelry' },
]

const category = (slug) => {
  const found = sampleCategories.find((item) => item.slug === slug)
  return { id: found.id, name: found.name, slug: found.slug }
}

// minutes: total length of the lessons
const course = (id, title, slug, level, price, minutes) => ({
  id: `sample-${id}`,
  title,
  thumbnail: null,
  level,
  price,
  category: category(slug),
  instructor: null,
  enrollments_count: 0,
  reviews_avg_course_rating: null,
  lessons_sum_duration: minutes * 60,
})

export const sampleCourses = [
  course(1, 'Your First Bowl: Hand-Building with Clay', 'pottery', 'beginner', '0.00', 95),
  course(2, 'Crochet a Striped Tote Bag', 'crochet-knitting', 'beginner', '18.00', 140),
  course(3, 'Botanical Embroidery: Lavender Hoop', 'embroidery', 'beginner', '15.00', 110),
  course(4, 'Macramé Wall Hanging from Five Knots', 'macrame', 'intermediate', '22.00', 165),
  course(5, 'Scented Soy Candles at Home', 'candle-making', 'beginner', '0.00', 75),
  course(6, 'Wire-Wrapped Rings and Pendants', 'jewelry', 'intermediate', '25.00', 130),
  course(7, 'Glazing and Decorating Ceramics', 'pottery', 'advanced', '35.00', 210),
  course(8, 'Knit Your First Sweater', 'crochet-knitting', 'intermediate', '30.00', 320),
]
