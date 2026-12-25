import { WorkspaceLayout } from "@/shared/Workspace";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
