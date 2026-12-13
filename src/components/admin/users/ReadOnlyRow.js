// import React from "react";

// const ReadOnlyRow = ({
//   isLoadingDelete,
//   contact,
//   handleEditClick,
//   handleDeleteClick,
// }) => {
//   return (
//      <tr className="trrows hover-red bg-white ">
//       <td className="bg-gold">{contact.id}</td>
//       <td>{contact.farmerid}</td>
//       <td>{contact.username}</td>
//       <td>{contact.email}</td>
//       <td>{contact.password}</td>
//       <td>{contact.phone}</td>
//       <td>{contact.joined}</td>
//       <td>{contact.company}</td>

//       <td>{contact.lastactive}</td>
//       <td>{contact.category}</td>
//       <td>{contact.status}</td>

//       <td>

//           <label className="pa4 hover-bg-transparent"onClick={(event) => handleEditClick(event, contact)}>
//             <i className="fas fa-edit f2 hover-gold"></i>
//             <span className="ml2"></span>
//           </label>
   
    
         
//          <label className="pa4 hover-bg-transparent"  onClick={() => handleDeleteClick(contact.id)}>
//             <i className="fas fa-trash f2 hover-yellow red"></i>
//             <span className="ml2"></span>
//           </label>
//       </td>
//     </tr>
//   );
// };

// export default ReadOnlyRow;


// ReadOnlyRow.js (Users table)
// Styled to match the Records page's ReadOnlyRow.js: striped rows, pill
// status badges instead of plain text, icon-only action buttons, and a
// per-row "deleting" state so a slow delete doesn't look frozen.

import React from "react";

const ReadOnlyRow = ({
  contact,
  handleEditClick,
  handleDeleteClick,
  selectedUsers = [],
  handleSelectUser = () => {},
  deletingId, // id of the row currently being deleted, or null
}) => {
  const status = String(contact?.status || "").toLowerCase();
  const category = contact?.category || "-";

  const isDeleting = deletingId === contact.id;

  const statusBadge = () => {
    if (status === "active") {
      return (
        <span className="dib br-pill ph3 pv2 bg-light-green dark-green fw6 f7 ba b--green">
          ● Active
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="dib br-pill ph3 pv2 bg-light-yellow dark-gray fw6 f7 ba b--gold">
          ⏳ Pending
        </span>
      );
    }
    return (
      <span className="dib br-pill ph3 pv2 bg-washed-red dark-red fw6 f7 ba b--light-red">
        ⛔ Disabled
      </span>
    );
  };

  const categoryBadge = () => {
    const isFarmer = String(category).toLowerCase() === "farmer";
    return (
      <span
        className={`dib br-pill ph3 pv2 fw6 f7 ba ${
          isFarmer
            ? "bg-washed-blue dark-blue b--blue"
            : "bg-washed-purple purple b--purple"
        }`}
      >
        {category}
      </span>
    );
  };

  return (
    <tr
      className={`
        striped--light-gray
        hover-bg-near-white
        bb
        b--black-10 fw4
        ${isDeleting ? "o-50" : ""}
      `}
    >
      {/* Select */}
      <td className="pa2 tc nowrap">
        <input
          type="checkbox"
          checked={selectedUsers.includes(contact.id)}
          onChange={() => handleSelectUser(contact.id)}
        />
      </td>

      {/* ID */}
      <td className="pa2 nowrap">{contact.id}</td>

      {/* Farmer ID */}
      <td className="pa2 nowrap">{contact.farmerid || "-"}</td>

      {/* Username */}
      <td className="pa2 nowrap fw6">{contact.username}</td>

      {/* Email */}
      <td className="pa2 nowrap">{contact.email}</td>

      {/* Phone */}
      <td className="pa2 nowrap">{contact.phone}</td>

      {/* Company */}
      <td className="pa2 nowrap">{contact.company}</td>

      {/* Route / village */}
      <td className="pa2 nowrap">
        {contact.route_name ? (
          <span>
            {contact.route_name}
            {contact.route_village && (
              <span className="f6 gray"> · {contact.route_village}</span>
            )}
          </span>
        ) : (
          <span className="gray">—</span>
        )}
      </td>

      {/* Category */}
      <td className="pa2 tc nowrap">{categoryBadge()}</td>

      {/* Status */}
      <td className="pa2 tc nowrap">{statusBadge()}</td>

      {/* Joined */}
      <td className="pa2 tc nowrap">{contact.joined || "-"}</td>

      {/* Last Active */}
      <td className="pa2 tc nowrap">{contact.lastactive || "-"}</td>

      {/* Actions */}
      <td className="pa2 tc nowrap">
        <button
          type="button"
          className="bn bg-transparent pointer mh1"
          onClick={(event) => handleEditClick(event, contact)}
          title="Edit"
        >
          <i className="fas fa-edit f4 gold hover-orange"></i>
        </button>

        <button
          type="button"
          className="bn bg-transparent pointer mh1"
          onClick={() => handleDeleteClick(contact.id, contact.category)}
          disabled={isDeleting}
          title={isDeleting ? "Deleting..." : "Delete"}
        >
          {isDeleting ? (
            <i className="fas fa-spinner fa-spin f4 red"></i>
          ) : (
            <i className="fas fa-trash f4 red hover-dark-red"></i>
          )}
        </button>
      </td>
    </tr>
  );
};

export default ReadOnlyRow;