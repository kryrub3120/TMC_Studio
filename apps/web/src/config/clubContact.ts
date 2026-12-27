/** Where a club asks for an offer. The one place that holds these. */
export const CLUB_CONTACT = {
  whatsapp: '48697319807',
  whatsappShown: '+48 697 319 807',
  email: 'support@tacticsmadeclear.store',
};

export const whatsappUrl = (message: string) =>
  `https://wa.me/${CLUB_CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
