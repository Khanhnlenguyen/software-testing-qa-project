import fs from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';

const file = new URL('../../../docs/openapi.yaml', import.meta.url);
export const spec = parse(fs.readFileSync(file, 'utf8'));

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(spec, 'openapi');

/** Trả về danh sách sai lệch giữa một phản hồi thật và đặc tả OpenAPI. */
export function contractErrors(method, pathname, status, body) {
  let response = spec.paths[pathname]?.[method.toLowerCase()]?.responses[status];
  if (!response) return [`${method} ${pathname} không khai báo mã ${status}`];
  let pointer = `#/paths/${pathname.replaceAll('/', '~1')}/${method.toLowerCase()}/responses/${status}`;
  if (response.$ref) pointer = response.$ref;
  const validate = ajv.compile({
    $ref: `openapi${pointer}/content/application~1json/schema`,
  });
  return validate(body) ? [] : validate.errors.map((e) => `${e.instancePath} ${e.message}`);
}
