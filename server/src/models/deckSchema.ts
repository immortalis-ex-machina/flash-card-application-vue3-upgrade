import {Schema, Types} from "mongoose";

import {cardSchema} from "./cardSchema";

export const deckSchema = new Schema({
  userId: {type: Types.ObjectId, required: true},
  deckName: String,
  coverColor: {type: String, match: /^#[0-9a-fA-F]{6}$/},
  cards: [cardSchema],
});
