import { useI18n } from '../i18n/i18n'

const RARITIES = ['milspec', 'restricted', 'classified', 'covert', 'gold'] as const

/** Kleine Legende unter dem Rad: was die Farben bedeuten. */
export function RarityLegend() {
  const { t } = useI18n()
  return (
    <ul className="k-legend">
      {RARITIES.map((r) => (
        <li key={r} className="k-legend-item" data-rarity={r}>
          <span className="k-legend-dot" aria-hidden="true" />
          {r === 'gold' ? t('rarity.goldOdds') : t(`rarity.${r}`)}
        </li>
      ))}
    </ul>
  )
}
