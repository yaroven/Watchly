import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from "@react-email/components";
import type { CSSProperties } from "react";
import type { ActionEmailCopy } from "./action-email-copy.const";

export interface ActionEmailProps {
  copy: ActionEmailCopy;
  locale: string;
  url: string;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const styles = {
  body: { backgroundColor: "#f4f4f5", fontFamily: FONT, margin: 0, padding: "32px 0" },
  container: {
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    maxWidth: "480px",
    padding: "32px",
  },
  brand: { color: "#71717a", fontSize: "14px", margin: "0 0 24px" },
  heading: { color: "#18181b", fontSize: "22px", lineHeight: "28px", margin: "0 0 16px" },
  text: { color: "#3f3f46", fontSize: "16px", lineHeight: "24px", margin: "0 0 24px" },
  button: {
    backgroundColor: "#18181b",
    borderRadius: "6px",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 600,
    padding: "12px 20px",
  },
  note: { color: "#71717a", fontSize: "13px", lineHeight: "20px", margin: "24px 0 0" },
  link: { color: "#3f3f46", wordBreak: "break-all" },
} satisfies Record<string, CSSProperties>;

export function ActionEmail({ copy, locale, url }: ActionEmailProps) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{copy.body}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Text style={styles.brand}>Watchly</Text>
          <Heading style={styles.heading}>{copy.heading}</Heading>
          <Text style={styles.text}>{copy.body}</Text>
          <Button href={url} style={styles.button}>
            {copy.action}
          </Button>
          <Text style={styles.note}>
            {copy.fallback}{" "}
            <Link href={url} style={styles.link}>
              {url}
            </Link>
          </Text>
          <Text style={styles.note}>{copy.ignore}</Text>
        </Container>
      </Body>
    </Html>
  );
}
