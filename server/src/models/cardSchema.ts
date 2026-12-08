import {Schema} from "mongoose";

export const cardSchema = new Schema({
  cardFront: String,
  cardBack: String,
  hint: {type: String, default: ''},
  reviewDueAt: Date,
  reviewIntervalDays: {type: Number, default: 0},
  reviewRevision: {type: Number, default: 0},
});
