// PrintableReceipt.js
import React from "react";
import { ReactToPrint } from "react-to-print";
import Receipt from "./Receipt";

const PrintableReceipt = ({ data }) => {
  return (
    <div>
      <ReactToPrint
        trigger={() => <button>Print Receipt</button>}
        content={() => this.componentRef}
      />
      <Receipt ref={(el) => (this.componentRef = el)} data={data} />
    </div>
  );
};

export default PrintableReceipt;
