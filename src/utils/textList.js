// Nettoie une liste de textes : garde les chaînes non vides et retire les doublons.
// Chaque texte devient unique dans la liste : il peut donc servir de key stable (§4),
// sans jamais utiliser la position dans le tableau.
export function toUniqueTextList(value) {
  if (!Array.isArray(value)) {
    return []
  }
  const texts = value.filter((item) => typeof item === 'string' && item.trim())
  return [...new Set(texts)]
}
