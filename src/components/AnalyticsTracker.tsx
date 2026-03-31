import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ReactGA from 'react-ga4';

// Remplace G-XXXXXXXXXX par ton VRAI identifiant de mesure Google Analytics
const TRACKING_ID = "G-SOWW4WQVMP"; 

// On initialise Google Analytics une seule fois
ReactGA.initialize(TRACKING_ID);

const AnalyticsTracker = () => {
  const location = useLocation();

  useEffect(() => {
    // À chaque fois que l'URL (location) change, on envoie l'info à Google
    ReactGA.send({ 
      hitType: "pageview", 
      page: location.pathname + location.search,
      title: document.title
    });
  }, [location]);

  return null; // Ce composant est invisible à l'écran
};

export default AnalyticsTracker;