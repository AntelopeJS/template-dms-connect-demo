import { DAY, NOW } from "./sample-db-calendar.mjs";
import { chance, int, pick, random, weighted } from "./sample-db-random.mjs";
/** @import { Product } from "./sample-db-catalog.mjs" */
/** @import { Order } from "./sample-db-sales.mjs" */

/** @typedef {1 | 2 | 3 | 4 | 5} Rating */

/**
 * A `reviews` row.
 * @typedef {object} Review
 * @property {number} review_id
 * @property {number} product_id
 * @property {number} customer_id
 * @property {Rating} rating
 * @property {string} title
 * @property {string} body
 * @property {number} created_at
 */

/**
 * The texts of one rating: those that fit any product, and those that fit only coffee or only a machine.
 * @typedef {{ any: string[], coffee: string[], machine: string[] }} Texts
 */

/** @type {Record<Rating, Texts>} */
const reviewTitles = {
  5: {
    any: ["Worth every dollar", "Does exactly what I hoped"],
    coffee: ["Best coffee I have bought", "Arrived fresh and smells amazing"],
    machine: ["Best upgrade to my kitchen"],
  },
  4: {
    any: [
      "Very good",
      "Solid choice",
      "Happy with it",
      "Great, small nitpicks",
    ],
    coffee: [],
    machine: [],
  },
  3: {
    any: ["It is fine", "Average", "Okay for the price"],
    coffee: [],
    machine: [],
  },
  2: {
    any: ["Not what I expected", "Disappointing", "Could be better"],
    coffee: [],
    machine: [],
  },
  1: {
    any: ["Would not buy again", "Poor quality"],
    coffee: ["Tasted stale"],
    machine: ["Stopped working"],
  },
};

/** @type {Record<Rating, Texts>} */
const reviewBodies = {
  5: {
    any: [
      "Delivery was quick and the packaging was great.",
      "I would order it again.",
    ],
    coffee: ["Smooth, balanced and consistent every morning."],
    machine: ["Consistent results every morning."],
  },
  4: {
    any: ["Would recommend with a small caveat."],
    coffee: ["Tastes great, shipping took a little long."],
    machine: ["Good value and easy to use."],
  },
  3: {
    any: ["Does the job but nothing special."],
    coffee: ["Some days great, some days flat."],
    machine: [],
  },
  2: {
    any: ["Quality did not match the price."],
    coffee: ["Needed a lot of tweaking to get a decent cup."],
    machine: ["Needed a lot of tweaking to get a decent result."],
  },
  1: {
    any: ["Support was slow to answer about the poor quality."],
    coffee: ["Bitter and flat, nothing like the description."],
    machine: [
      "Broke after a few weeks.",
      "Support was slow and the product was faulty.",
    ],
  },
};

/**
 * Picks a text that fits a product.
 * @param {Texts} texts The texts of the rating.
 * @param {Product} product The reviewed product.
 * @returns {string} The text.
 */
function pickText(texts, product) {
  if (product.isBeans) return pick([...texts.any, ...texts.coffee]);
  if (product.isMachine) return pick([...texts.any, ...texts.machine]);
  return pick(texts.any);
}

/**
 * Clamps a whole number of stars into the range `reviews.rating` allows.
 * @param {number} stars The stars, a whole number.
 * @returns {Rating} The rating.
 */
function clampRating(stars) {
  if (stars === 2 || stars === 3 || stars === 4) return stars;
  return stars < 2 ? 1 : 5;
}

/**
 * Draws the reviews: some delivered order lines get one, once per customer and product.
 * @param {Order[]} orders The orders, oldest first.
 * @returns {Review[]} The reviews.
 */
export function buildReviews(orders) {
  /** @type {Review[]} */
  const reviews = [];
  /** @type {Set<string>} */
  const reviewed = new Set();
  for (const order of orders) {
    if (order.status !== "delivered") continue;
    const customerId = order.customer_id;
    for (const item of order.items) {
      const key = `${customerId}:${item.product_id}`;
      if (reviewed.has(key) || !chance(0.26)) continue;
      const created =
        (order.deliveredAt ?? order.created_at + 5 * DAY) + int(2, 25) * DAY;
      if (created > NOW) continue;
      reviewed.add(key);
      const { bias } = item.product;
      const base = weighted([
        [5, 56],
        [4, 26],
        [3, 9],
        [2, 5],
        [1, 4],
      ]);
      const rating = clampRating(
        base + (random() < Math.abs(bias) ? Math.sign(bias) : 0),
      );
      reviews.push({
        review_id: reviews.length + 1,
        product_id: item.product_id,
        customer_id: customerId,
        rating,
        title: pickText(reviewTitles[rating], item.product),
        body: pickText(reviewBodies[rating], item.product),
        created_at: created,
      });
    }
  }
  return reviews;
}

/**
 * Sets each product's `rating_avg` to the mean of its reviews, rounded to cents, or null with none.
 * @param {Product[]} products The catalog products.
 * @param {Review[]} reviews The reviews.
 */
export function rateProducts(products, reviews) {
  for (const product of products) {
    const own = reviews.filter(
      (review) => review.product_id === product.product_id,
    );
    product.rating_avg =
      own.length > 0
        ? Math.round(
            (own.reduce((sum, review) => sum + review.rating, 0) / own.length) *
              100,
          ) / 100
        : null;
  }
}
