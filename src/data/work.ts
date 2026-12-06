export interface WorkEntry {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  metric: string;
  featured: boolean;
}

export const work: WorkEntry[] = [
  {
    slug: 'kubernetes-rbac-operator',
    title: 'Kubernetes RBAC Operator',
    description:
      'A custom operator that turned two-hour manual RBAC provisioning into declarative configuration that maintains itself.',
    tags: ['java-operator-sdk', 'kubernetes', 'grpc'],
    metric: '2h → ~8min provisioning',
    featured: true,
  },
  {
    slug: 'authorization-platform',
    title: 'Authorization Platform',
    description:
      'OPA policy bundles distributed to every service, so authorization is a sub-millisecond local decision with no central server.',
    tags: ['opa', 'rego', 'distributed-systems'],
    metric: '30+ consuming services',
    featured: true,
  },
  {
    slug: 'authentication-platform',
    title: 'Authentication Platform',
    description:
      'The authentication management layer for a financial-services platform: a stateless gRPC facade over the identity provider, with declarative credential provisioning.',
    tags: ['spring-boot', 'grpc', 'oauth2-oidc'],
    metric: '1M+ daily auth requests',
    featured: false,
  },
  {
    slug: 'rambi',
    title: 'Rambi: Agent Harness',
    description:
      'A desktop harness that carries a ticket from routing and planning through implementation, verification and code review across a multi-repo platform, behind human approval gates.',
    tags: ['agent-harness', 'electron', 'llm'],
    metric: '62% cheaper planning',
    featured: true,
  },
];
