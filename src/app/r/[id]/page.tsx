import ReceiptLoader from "@/components/ReceiptLoader";

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReceiptLoader receiptId={id} />;
}
