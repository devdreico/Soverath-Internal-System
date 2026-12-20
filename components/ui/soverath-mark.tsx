import Image from "next/image";
import styles from "./soverath-mark.module.css";

type SoverathMarkProps = {
  size?: "small" | "medium" | "large";
};

export function SoverathMark({ size = "medium" }: SoverathMarkProps) {
  return (
    <span className={`${styles.mark} ${styles[size]}`} data-brand-mark aria-hidden="true">
      <span className={styles.plate}>
        <Image
          src="/soverath-logo.png"
          alt=""
          width={1109}
          height={1089}
          sizes="50px"
          data-brand-logo
        />
      </span>
    </span>
  );
}
