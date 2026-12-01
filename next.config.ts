import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@libsql/client', 'bcryptjs', 'jspdf', 'jspdf-autotable'],
};

export default nextConfig;
