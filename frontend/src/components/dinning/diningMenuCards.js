
import diningMenuCard1 from '../../Assets/banner1.jpg';
import diningMenuCard2 from '../../Assets/banner2.jpg';

export const USER_UPLOADED_MENU_CARD = diningMenuCard1;
export const USER_UPLOADED_MENU_CARD_2 = diningMenuCard2;

const MASTER_10_MENU_PAGES = [];

export const getRestaurantMenuCards = () => {
  return MASTER_10_MENU_PAGES;
};

export default {
  USER_UPLOADED_MENU_CARD,
  USER_UPLOADED_MENU_CARD_2,
  getRestaurantMenuCards,
};
