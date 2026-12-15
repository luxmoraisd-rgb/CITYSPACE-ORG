import Eventscard from "../events/Eventscard";
import storeBannerImg from "../../Assets/stores banner.jpg";

export default function StoreListingCard({
  store,
  product,
  categoryTitle,
  badge,
  onOpen,
}) {
  const isProduct = Boolean(product);
  const item = store || product || {};
  const storeId = store?.id || (product?.vendorId ? `STORE_${product.vendorId}` : "");
  const itemId = storeId || product?.productId || product?.productName || "";
  const location = store?.location || store?.storeLocation ||
    product?.productLocation || product?.brand || categoryTitle || "City Centre";
  const storeName = store?.name || product?.productName || "Store";
  const locationName = String(location).split(",")[0].trim();
  const nameBeforeLocation = storeName.slice(0, -locationName.length);
  const title =
    store?.name &&
    locationName &&
    storeName.slice(-locationName.length).toLowerCase() === locationName.toLowerCase() &&
    /[\s,]$/.test(nameBeforeLocation) &&
    nameBeforeLocation.trim()
      ? `${nameBeforeLocation.trim().replace(/,$/, "")}, ${locationName}`
      : storeName;
  const price = isProduct
    ? `₹${Number(product.productPrice ?? product.price ?? 0).toLocaleString("en-IN")}`
    : undefined;
  const route = `/store/${encodeURIComponent(storeId)}`;
  const openItem = () => {
    if (onOpen) onOpen(item, storeId);
  };

  const favoriteItem = store
    ? {
        id: `experience:${store.id}`,
        eventId: store.id,
        title: store.name,
        category: store.category || "Store",
        location: store.location,
        image: store.image,
        route,
        state: { store },
      }
    : undefined;

  return (
    <Eventscard
      id={itemId}
      title={title}
      location={location}
      date={store?.hoursBanner || "Open Today • 10:00 AM - 9:30 PM"}
      price={price}
      originalPrice={
        isProduct &&
        Number(product.originalPrice) > Number(product.productPrice ?? product.price ?? 0)
          ? product.originalPrice
          : undefined
      }
      image={store?.image || product?.productImage}
      fallbackImage={storeBannerImg}
      category={store?.category || product?.subcategoryId || categoryTitle || "Store"}
      badge={badge}
      rating={store?.rating}
      type="store"
      actionText={isProduct ? "View Store" : "Visit Store"}
      targetRoute={route}
      priceLabel={isProduct ? "PRICE" : ""}
      showPrice={isProduct}
      showDateChip={!isProduct}
      showFavorite={!isProduct}
      favoriteItem={favoriteItem}
      subtitle={
        isProduct
          ? product.productDescription || product.shortDescription || product.brand
          : undefined
      }
      onCardClick={openItem}
      onActionClick={openItem}
    />
  );
}
