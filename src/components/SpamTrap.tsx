/**
 * Hidden "website" field for contact forms. People never see or reach it, so
 * anything typed here came from a bot; the contact-form function drops those.
 */
const SpamTrap = ({ id }: { id: string }) => (
  <div
    aria-hidden="true"
    style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}
  >
    <label htmlFor={id}>Website</label>
    <input type="text" id={id} name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
  </div>
);

export default SpamTrap;
