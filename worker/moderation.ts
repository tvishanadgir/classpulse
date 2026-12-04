import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'
const matcher=new RegExpMatcher({...englishDataset.build(),...englishRecommendedTransformers})
/** Local English profanity/slur screening. No student text is sent to a moderation service. */
export function hasOffensiveLanguage(text:string):boolean {
  const normalized=text.normalize('NFKC').replace(/\p{Cf}/gu,'')
  const joined=normalized
    .replace(/\b(?:[\p{L}\p{N}][\s._*-]+){2,}[\p{L}\p{N}]\b/gu,word=>word.replace(/[\s._*-]/g,''))
    .replace(/(?<=[\p{L}\p{N}])[._*'’-]+(?=[\p{L}\p{N}])/gu,'')
  return matcher.hasMatch(normalized)||matcher.hasMatch(joined)
}
