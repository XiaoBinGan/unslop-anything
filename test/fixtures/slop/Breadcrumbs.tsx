export function CheckoutHeader() {
  return (
    <Breadcrumbs
      items={[
        { label: "Home", href: "/" },
        { label: "Cart", href: "/cart" },
      ]}
    />
  );
}
