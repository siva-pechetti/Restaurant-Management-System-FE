// components/FoodImage.jsx
// Picture of a dish. If the dish has no image (or the link is broken),
// it shows the dish's initials on a soft beige tile instead.
//
// Props:
//   name      - dish name, used for the initials and the alt text
//   imageUrl  - link to the picture (can be empty)
//   className - sets the size and shape, e.g. "thumb thumb-sm" or "dish-card-image"

import { useEffect, useState } from 'react';
import { getInitials } from '../utils/formatters';

function FoodImage({ name, imageUrl, className = '' }) {
  const [failed, setFailed] = useState(false);

  // If the link changes (for example while typing in the form), try loading it again
  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`food-image ${className}`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className={`food-image food-image-empty ${className}`} role="img" aria-label={name}>
      <span>{getInitials(name || '?')}</span>
    </span>
  );
}

export default FoodImage;
