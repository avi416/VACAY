import { benefits, type ContentIcon } from "@/content/shared";
import { Icon } from "@/components/ui/Icon";
import styles from "./benefits-strip.module.css";

/** The four benefits: a decorative icon in a circle above its title, in equal columns split by thin rules. */
export function BenefitsStrip({ items = benefits }: { items?: { icon: ContentIcon; text: string }[] }) {
  return (
    <div className={styles.frame}>
      <ul className={styles.list}>
        {items.map(({ icon, text }) => (
          <li key={text} className={styles.item}>
            <span className={styles.plate}>
              <Icon name={icon} />
            </span>
            <span className={styles.text}>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
