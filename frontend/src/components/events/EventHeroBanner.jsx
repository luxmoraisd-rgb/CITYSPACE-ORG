import React from "react";
import CategoryHeroBanner from "../common/CategoryHeroBanner";
import "./EventHeroBanner.css";

export default function EventHeroBanner({
  title,
  description,
  image,
  ctaText,
  onCtaClick,
  tagline = "DISCOVER • BOOK • EXPERIENCE",
  titleVariant = "bounce-drop",
}) {
  return (
    <CategoryHeroBanner
      category="events"
      title={title}
      description={description}
      image={image}
      ctaText={ctaText}
      onCtaClick={onCtaClick}
      tagline={tagline}
      titleVariant={titleVariant}
    />
  );
}
