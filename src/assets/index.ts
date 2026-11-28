import corridorFleetImage from './images/corridor-fleet.jpg';
import heroIndianHighwayImage from './images/hero-indian-highway.jpg';
import ruralDepotImage from './images/rural-depot.jpg';

export const EDITORIAL_IMAGES = {
  heroHighway: {
    src: heroIndianHighwayImage,
    alt: 'Commercial freight truck travelling along a paved two-lane rural Indian highway bordered by green farmland and trees in morning light',
  },
  ruralDepot: {
    src: ruralDepotImage,
    alt: 'Logistics coordinator reviewing a dispatch manifest beside stacked pallets at a rural agricultural loading bay',
  },
  corridorFleet: {
    src: corridorFleetImage,
    alt: 'Aerial perspective of a paved regional highway winding through green farmlands toward a rural logistics hub',
  },
} as const;
