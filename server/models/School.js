const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    type: { type: String, enum: ['private', 'public', 'federal'], required: true },
    level: { type: String, enum: ['primary', 'secondary', 'both'], default: 'secondary' },
    country: { type: String, default: 'Nigeria' },
    state: { type: String, required: true },
    lga: { type: String, default: '' },
    city: { type: String },
    address: { type: String },
    fees: {
      tuition: { type: Number, default: 0 },
      boarding: { type: Number, default: 0 },
    },
    curriculum: {
      type: [String],
      enum: ['WAEC', 'NECO', 'IGCSE', 'IB', 'Cambridge', 'BECE', 'WASSCE'],
      default: ['WAEC'],
    },
    facilities: [{ type: String }],
    images: [{ type: String }],
    videos: [{ type: String }],
    campusStory: { type: String, default: '' },
    description: { type: String },
    achievements: [
      {
        id: { type: String },
        title: { type: String },
        category: { type: String },
        year: { type: String },
        description: { type: String },
      },
    ],
    jambReports: [
      {
        id: { type: String },
        year: { type: String },
        studentName: { type: String },
        photo: { type: String },
        subjects: [{ subject: { type: String }, score: { type: Number } }],
        total: { type: Number },
      },
    ],
    waecReports: [
      {
        id: { type: String },
        year: { type: String },
        studentName: { type: String },
        photo: { type: String },
        grades: [{ subject: { type: String }, grade: { type: String } }],
      },
    ],
    profileViews: { type: Number, default: 0 },
    // Daily profile views, keyed YYYY-MM-DD (Africa/Lagos). Powers the owner's views trend chart.
    viewsByDay: { type: Map, of: Number, default: {} },
    enquiryCount: { type: Number, default: 0 },
    contact: {
      phone: { type: String },
      email: { type: String },
      website: { type: String },
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    isFeatured: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    listingPaymentRef: { type: String },

    admission: {
      isOpen:       { type: Boolean, default: false },
      type:         { type: String, enum: ['general', 'class-based'], default: 'general' },
      session:      { type: String, default: '' },
      generalPrice: { type: Number, default: 0 },
      classes: [
        {
          name:        { type: String },
          price:       { type: Number, default: 0 },
          isAvailable: { type: Boolean, default: true },
        },
      ],
      description: { type: String, default: '' },
      deadline:    { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('School', schoolSchema);
