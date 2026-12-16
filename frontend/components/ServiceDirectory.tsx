import serviceData from "../public/data/services.json";

type ServiceCategory = { name: string; items: string[] };

const categories = serviceData.categories as ServiceCategory[];

export default function ServiceDirectory() {
  return (
    <div className="service-directory">
      {categories.map((category) => (
        <details className="service-category" key={category.name}>
          <summary><span>{category.name}</span><span className="service-category-count">{category.items.length} listed</span></summary>
          <ul className="service-name-list">
            {category.items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
          </ul>
        </details>
      ))}
    </div>
  );
}
