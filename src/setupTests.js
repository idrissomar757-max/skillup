// Préparation des tests (vitest) : dictionnaires anglais et arabe enregistrés d'avance,
// car l'application les charge à la demande (import dynamique)
import { registerDictionary } from './i18n/translations.js'
import ENGLISH from './i18n/dictionaries/en.js'
import ARABIC from './i18n/dictionaries/ar.js'

registerDictionary('en', ENGLISH)
registerDictionary('ar', ARABIC)
