const normalizeCategoryTokens = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .match(/[a-z0-9]+/g)
    ?.map((token) =>
      token === "activities"
        ? "activity"
        : token.length > 3 && token.endsWith("s") && !token.endsWith("ss")
          ? token.slice(0, -1)
          : token
    ) || [];

const containsCategoryPhrase = (eventTokens, selectedTokens) =>
  eventTokens.some((_, start) =>
    selectedTokens.every((token, offset) => eventTokens[start + offset] === token)
  );

export const matchesEventCategory = (event, selectedCategory) => {
  const selectedTokens = normalizeCategoryTokens(selectedCategory);
  if (selectedTokens.length === 0) return true;

  return [event?.category, event?.categoryName, event?.subcategory, event?.subcategoryName]
    .some((value) =>
      containsCategoryPhrase(normalizeCategoryTokens(value), selectedTokens)
    );
};
