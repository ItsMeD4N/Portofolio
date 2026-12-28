// source.config.ts
import {
  defineConfig,
  defineDocs,
  frontmatterSchema
} from "fumadocs-mdx/config";
import { z } from "zod";
var source_config_default = defineConfig({
  lastModifiedTime: "git",
  mdxOptions: {
    providerImportSource: "@/mdx-components.tsx"
  }
});
var { docs, meta } = defineDocs({
  dir: "src/data/experience/content",
  docs: {
    schema: frontmatterSchema.extend({
      date: z.string(),
      current: z.boolean().optional(),
      pinned: z.boolean().optional(),
      // listed above everything else, whatever its date
      tags: z.array(z.string()).optional(),
      version: z.string().optional()
    })
  }
});
export {
  source_config_default as default,
  docs,
  meta
};
