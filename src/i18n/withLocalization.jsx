import { cloneElement, isValidElement } from 'react'
import { useLanguage } from './languageCore.js'
import { translateText } from './translations.js'

function translateTree(node, language, skipTranslation = false) {
  if (typeof node === 'string') {
    return skipTranslation ? node : translateText(node, language)
  }

  if (Array.isArray(node)) {
    const translatedChildren = node.map((child) => translateTree(child, language, skipTranslation))
    return translatedChildren.every((child, index) => child === node[index])
      ? node
      : translatedChildren
  }

  if (!isValidElement(node)) {
    return node
  }

  const translatedProps = {}
  const skipElementTranslation = skipTranslation || node.props.translate === 'no'
  const translatedChildren = translateTree(node.props.children, language, skipElementTranslation)
  if (translatedChildren !== node.props.children) {
    translatedProps.children = translatedChildren
  }

  const textAttributes = ['aria-label', 'aria-description', 'alt', 'placeholder', 'title']
  textAttributes.forEach((attribute) => {
    if (!skipElementTranslation && typeof node.props[attribute] === 'string') {
      const translatedValue = translateText(node.props[attribute], language)
      if (translatedValue !== node.props[attribute]) {
        translatedProps[attribute] = translatedValue
      }
    }
  })

  if (
    node.type === 'input' &&
    ['button', 'reset', 'submit'].includes(node.props.type) &&
    !skipElementTranslation &&
    typeof node.props.value === 'string'
  ) {
    const translatedValue = translateText(node.props.value, language)
    if (translatedValue !== node.props.value) {
      translatedProps.value = translatedValue
    }
  }

  if (Object.keys(translatedProps).length === 0) {
    return node
  }

  // Enfants multiples : on les passe un par un (et non en tableau) pour que React
  // les traite comme des enfants statiques, sans avertissement « unique key ».
  if (Array.isArray(translatedProps.children)) {
    const { children, ...otherProps } = translatedProps
    return cloneElement(node, otherProps, ...children)
  }

  return cloneElement(node, translatedProps)
}

// Traduit les libellés JSX d’un composant sans modifier les données utilisateur.
//
// Fonctionnement : le composant est appelé comme une fonction de rendu, Component(props),
// pour récupérer son arbre JSX et en traduire les textes avant de le rendre.
// Ses hooks s’exécutent donc dans LocalizedComponent. C’est valable ici, car le composant
// enveloppé ne change jamais et ses hooks sont donc appelés toujours dans le même ordre.
// Limites assumées :
// - seuls les textes écrits dans le JSX du composant sont traduits (pas ceux de ses enfants,
//   qui doivent être enveloppés eux aussi) ;
// - le composant doit être une fonction simple (pas memo, forwardRef ni classe) ;
//   sinon, il est rendu normalement, sans traduction.
export function withLocalization(Component) {
  if (typeof Component !== 'function' || Component.prototype?.isReactComponent) {
    return Component
  }

  function LocalizedComponent(props) {
    const { language } = useLanguage()
    const tree = Component(props)
    // En français (langue source), aucun texte n’est à traduire
    return language === 'fr' ? tree : translateTree(tree, language)
  }

  LocalizedComponent.displayName = `Localized(${Component.displayName || Component.name || 'Component'})`
  return LocalizedComponent
}
