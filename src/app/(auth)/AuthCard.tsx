import type { ReactNode } from "react";
import Container from "@cloudscape-design/components/container";
import Header from "@cloudscape-design/components/header";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <Container header={<Header variant="h1" description={subtitle}>{title}</Header>}>
        {children}
      </Container>
    </div>
  );
}
