import Image from "next/image";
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
      <Image src="/dashtop-logo.png" alt="Dashtop" width={606} height={132} className="dashtop-wordmark mx-auto mb-5 h-auto w-48" />
      <Container header={<Header variant="h1" description={subtitle}>{title}</Header>}>
        {children}
      </Container>
    </div>
  );
}
