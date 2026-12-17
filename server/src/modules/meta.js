import { Router } from 'express';
import { ROLES } from '../core/roles.js';
import { CONSENT_PURPOSES } from '../core/consent.js';

/** Public lookups the client needs to build its forms. */
export default {
  name: 'meta',
  create({ policy }) {
    const r = Router();
    r.get('/', (req, res) => {
      res.json({
        roles: Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [k, v.label])),
        crops: Object.fromEntries(Object.entries(policy.crops).map(([k, v]) => [k, v.name])),
        consentPurposes: CONSENT_PURPOSES,
        requiredConsents: policy.consentRequired,
      });
    });
    return r;
  },
};
